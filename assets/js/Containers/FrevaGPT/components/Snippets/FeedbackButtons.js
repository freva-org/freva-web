import React, { useState, useRef } from "react";
import { useDispatch } from "react-redux";
import PropTypes from "prop-types";

import { Col } from "react-bootstrap";

import { IconContext } from "react-icons";

import {
  FaRegThumbsUp,
  FaRegThumbsDown,
  FaThumbsDown,
  FaThumbsUp,
} from "react-icons/fa";

import { fetchWithAuth, grepThreadID } from "../../utils";
import { setMessageToastContent, setShowMessageToast } from "../../actions";

function FeedbackButtons({ elementIndex, givenValue, defaultColor }) {
  const [thumb, setThumb] = useState(givenValue);
  const thumbRef = useRef(givenValue);

  const dispatch = useDispatch();

  const thumbValues = {
    thumbsUp: {
      size: 20,
      className: "me-1",
    },
    thumbsDown: {
      size: 20,
    },
  };

  const ThumbsUpIcon = thumb === "up" ? FaThumbsUp : FaRegThumbsUp;
  const ThumbsDownIcon = thumb === "down" ? FaThumbsDown : FaRegThumbsDown;

  async function handleFeedback(value) {
    if (thumbRef.current !== value) {
      thumbRef.current = value;
      setThumb(value);
    } else {
      thumbRef.current = "remove";
      setThumb("");
    }

    const response = await fetchWithAuth(`/api/chatbot/userfeedback`, {
      method: "POST",
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Freva-Thread-Id": grepThreadID(), // should always be set
      },
      body: JSON.stringify({
        thread_id: grepThreadID(),
        feedback_index: elementIndex,
        feedback: thumbRef.current,
      }),
    });

    const message = await response.json();
    const toastContent = { color: "", message: message.detail };

    if (response.ok) {
      toastContent.color = "success";
    } else {
      toastContent.color = "danger";
    }

    dispatch(setMessageToastContent(toastContent));
    dispatch(setShowMessageToast(true));
  }

  return (
    <Col className="d-flex justify-content-end">
      <IconContext.Provider value={thumbValues.thumbsUp}>
        <ThumbsUpIcon
          onClick={() => handleFeedback("up")}
          color={thumb === "up" ? "green" : defaultColor}
          role="button"
        />
      </IconContext.Provider>
      <IconContext.Provider value={thumbValues.thumbsDown}>
        <ThumbsDownIcon
          onClick={() => handleFeedback("down")}
          color={thumb === "down" ? "red" : defaultColor}
          role="button"
        />
      </IconContext.Provider>
    </Col>
  );
}

FeedbackButtons.propTypes = {
  elementIndex: PropTypes.number,
  givenValue: PropTypes.string,
  defaultColor: PropTypes.string,
};

export default FeedbackButtons;
