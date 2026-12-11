import { isEmpty, has } from "lodash";

import { browserHistory } from "react-router";

import { getCookie } from "../../utils";

import * as constants from "./constants";

export function formatCode(mode, data) {
  /**
   * Given string of code is parsed as json and splitted by linebreak into seperate code parts
   *
   * @param {string} mode - String determining if given Data is "Code" or "CodeOutput"
   * @param {string} data - String containing unformatted code
   * @returns {array} Array of code snippets
   */
  let shortData = data;

  // replace first linebreak in code got from old thread
  if (data.startsWith("\\n")) {
    shortData = data.replace("\\n", "");
  }

  let codeSnippets;
  let rawCode;

  try {
    if (mode === "Code") {
      rawCode = JSON.parse(shortData).code;
    } else if (mode === "CodeOutput") {
      rawCode = shortData;
    }
    //rawCode = shortData;
    codeSnippets = rawCode.split("\\n");
  } catch (err) {
    // do something
  }

  return codeSnippets;
}

export function truncate(value) {
  /**
   * Truncates given value to 32 signs
   *
   * @param {string} value - String to truncate
   * @returns {string} Truncated string
   */
  const trunc = value.substring(0, 42) + "\u2026";
  return trunc;
}

export function resizeInputField(id) {
  /**
   * Resizes textarea
   *
   * @param {string} id - Name of input field
   */
  const inputField = document.getElementById(id);
  const style = inputField.style;

  style.height = inputField.style.minHeight = "auto";
  style.minHeight = `${Math.min(inputField.scrollHeight, parseInt(inputField.style.maxHeight))}px`;
  style.height = `${inputField.scrollHeight}px`;
}

export function resetInputField(id) {
  /**
   * Resizes input field to singulat height
   *
   * @param {string} id - Id of input field
   */
  const inputField = document.getElementById(id);
  const style = inputField.style;

  style.height = "calc(1.5em + .75rem + 2px)";
}

function isLastPage(totalNumber, currentPageNumber) {
  /**
   * Checks if given page is last page by calculating the number of pages
   * based on page size (constants.THREAD_NUMBER) and total number of threads
   *
   * @param {number} totalNumber - Total number of threads
   * @param {number} currentPageNumber - Current page number to compare to total number of pages
   * @returns {boolean} Boolean indicating if current page is last page
   */
  if (totalNumber === 0) {
    return true;
  } else {
    const totalPageNumber = Math.ceil(totalNumber / constants.THREAD_NUMBER);
    return currentPageNumber === totalPageNumber - 1;
  }
}

export function setGivenFeedbackValue(variantObject) {
  /**
   * Returns feedback value if feedback in given variantObject
   *
   * @param {object} variantObject - Object containing chat variant and content (optionally also feedback)
   * @returns {string} String containing feedback value ("up" or "down")
   */
  let feedbackValue = "";

  if ("feedback" in variantObject) {
    feedbackValue = variantObject.feedback;
  }

  return feedbackValue;
}

export function grepThreadID() {
  /**
   * Extracts thread id from current URL
   *
   * @returns {string} String containing extracted thread id or nothing
   */
  const givenQueryParams = browserHistory.getCurrentLocation().query;
  if (
    Object.hasOwn(givenQueryParams, "thread_id") &&
    !isEmpty(givenQueryParams.thread_id)
  ) {
    return givenQueryParams.thread_id;
  } else {
    return "";
  }
}

export function updateUrl(searchParameter) {
  /**
   * Updates url with given search parameters
   *
   * @param {object} searchParameter - Object of serach parameters
   */
  browserHistory.push({
    pathname: "/chatbot/",
    search: searchParameter,
  });
}

export function extractElements(content, variant) {
  /**
   * Extracts element from given object based on given variant
   *
   * @param {object} content - Object containing bot results
   * @param {string} variant - String containing variant name
   * @returns {object} - Object containing filtered results
   */
  // should be only one resulting item
  return content.filter((elem) => elem.variant === variant)[0];
}

export function extractOutput(content, mode) {
  /***
   * Extracts CodeOutput based on given content type
   *
   * @param {object} content - Object containing output details
   * @param {string} mode - Either "output" or "error"
   * @returns {string} - String containing formatted output
   */
  let output = "";

  if (!isEmpty(content)) {
    if (typeof content.content === "string") {
      output = content.content;
    } else {
      let valid_keys = [];
      if (mode === "output") {
        valid_keys = ["stdout", "result_repr"];
      } else {
        valid_keys = ["stderr", "error"];
      }

      for (const [key, value] of Object.entries(content.content)) {
        if (valid_keys.includes(key) && value !== "") {
          if (output === "") {
            output += value;
          } else {
            output += "\n" + value;
          }
        }
      }
    }
  }
  return output;
}

export function calculatePercentage(values) {
  let percentage = undefined;

  if (has(values, "progress")) {
    percentage =
      Math.round(
        ((values.progress.current * 100) / values.progress.total) * 100
      ) / 100;
  }

  return percentage;
}

/*-------------------------------------------------------------------------------------------------
 *                                  Authentication related functions
-------------------------------------------------------------------------------------------------*/
export async function getAuthToken() {
  /**
   * Retrieves authentication token
   *
   * @returns {string} If token available, a string containing the authentication token is returned
   */
  try {
    const response = await fetch("/get-current-token/");
    const data = await response.json();
    return data.success ? `Bearer ${data.token_data.access_token}` : null;
  } catch (e) {
    return null;
  }
}

export async function fetchWithAuth(url, options = {}) {
  /**
   * Constructs fetch call using the given url and options and adds header including an authentication token
   *
   * @param {string} url - Endpoint to fetch data from
   * @param {object} options - Object of options given to the fetch request (e.g. query parameter)
   * @returns {function} Fetch call including the given parameters as well as authentication headers
   */
  const token = await getAuthToken();
  const csrfToken = getCookie("csrftoken");

  const headers = { ...options.headers };

  if (token) {
    headers["X-Freva-User-Token"] = token;
  }

  if (csrfToken) {
    headers["X-CSRFToken"] = csrfToken;
  }

  return fetch(url, { ...options, headers });
}

/*-------------------------------------------------------------------------------------------------
 *                                        Endpoint requests
-------------------------------------------------------------------------------------------------*/
export async function successfulPing() {
  /**
   * Pings bot backend to determine if bot is available
   *
   * @returns {boolean} Boolean determining if bot is available (successful ping) or not
   */
  let pingSuccessful = false;

  try {
    const response = await fetchWithAuth("/api/chatbot/ping");
    if (response.ok) {
      pingSuccessful = true;
    }
  } catch (err) {
    pingSuccessful = false;
  }

  return pingSuccessful;
}

export async function requestUserThreads(page, query) {
  /**
   * Requests differen thread endpoints based on given parameters and returns response
   *
   * @param {number} page - Number of page which content should be requested
   * @param {string} query - String containing the serach query
   * @returns {object} Object containing the requested threads in an array and boolean stating
   * if there are more threads available
   */
  const returnValues = { threads: [], hasMore: false };

  const endpoint = query ? "searchthreads" : "getuserthreads";
  const response = await fetchWithAuth(`/api/chatbot/${endpoint}`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      num_threads: constants.THREAD_NUMBER,
      page,
      query: query ? query : "",
    }),
  });

  if (response.ok) {
    const values = await response.json();
    if (Array.isArray(values) && !isEmpty(values)) {
      returnValues.threads = values[0];
      returnValues.hasMore = !isLastPage(values[1], page);
    }
  }

  return returnValues;
}

export async function handleThreadsRequest(
  page,
  query,
  setLoading,
  setThreads,
  setHasMore
) {
  /**
   * Requests thread endpoint providing page and query while also handling setting states
   * according to the request response
   *
   * @param {number} page - Number of the page which content should be requested
   * @param {string} query - String contasining search query
   * @param {function} setLoading - Setter function to set loading state (boolean)
   * @param {function} setThreads - Setter function to set threads content (array of objects)
   * @param {function} setHasMore - Setter function to set state of hasMore (determines if there
   * are more results) (boolean)
   */
  setLoading(true);
  if (page === 0) {
    setThreads([]);
  }
  const response = await requestUserThreads(page, query ? query : undefined);
  setThreads((prevThreads) => [...prevThreads, ...response.threads]);
  setHasMore(response.hasMore);
  setLoading(false);
}

export async function requestEditEndpoint(index) {
  /**
   * Request backend endpoint handling editing user input
   *
   * @param {number} index - Integer value of changed user input within conversation
   * @returns {object} Object containing conversation history until changed user input and new thread id
   */

  let results = { history: [], new_thread_id: "" };
  const headers = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  // only send threadId if given
  if (grepThreadID()) {
    headers["X-Freva-Thread-Id"] = grepThreadID();
  }

  // if index == 0 the first element is changed which is equal to starting a new chat
  // so we don't need a history and therefore skip requesting and setting it via the editthread endpoint
  if (index !== 0) {
    const response = await fetchWithAuth(`/api/chatbot/editthread`, {
      method: "POST",
      credentials: "same-origin",
      headers,
      body: JSON.stringify({
        source_thread_id: grepThreadID(),
        user_index: index,
      }),
    });

    // as soon as this request is finished and we got the answers
    if (response.ok) {
      results = await response.json();
    } else {
      results.history = [
        {
          varaint: "FrontendError",
          content: "There was an issue fetching the previous part of the chat.",
        },
      ];
      results.new_thread_id = "";
    }
  }

  return results;
}

/*-------------------------------------------------------------------------------------------------
 *                                  Scrolling related functions
-------------------------------------------------------------------------------------------------*/
export function chatExceedsWindow() {
  /**
   * Checks wether the chat content (scrollHeight of the chat container) exceeds the visible part
   * of the chat window
   *
   * @returns {boolean} Boolean determining if chat content is larger than visible part of the
   * chat container
   */
  const wholeWindowHeight = document.documentElement.clientHeight * 0.8;
  const inputHeight = document.getElementById("botInput").clientHeight;
  const chatHeight = document.getElementById("chatContainer").scrollHeight;

  const chatExceedsWindowHeight = wholeWindowHeight - inputHeight < chatHeight;

  return chatExceedsWindowHeight;
}

export function scrollToChatBottom() {
  /**
   * Scrolling to the bottom of the chat container
   */
  document.getElementById("chatContainer").scrollTo({
    top: document.getElementById("chatContainer").scrollHeight,
    behavior: "smooth",
  });
}

export function scrollToChatTop() {
  /**
   * Scrolling to the top of the chat container
   */
  document
    .getElementById("chatContainer")
    .scrollTo({ top: 0, behavior: "smooth" });
}
