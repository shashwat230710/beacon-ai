import os
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import cv2
import numpy as np
import pytest

from media.frame_extractor import extract_frames, get_video_info
from ml.video_predictor import VideoPredictor


def _make_test_video(path, seconds=4, fps=10, size=(160, 120), varying=True):
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    out = cv2.VideoWriter(path, fourcc, fps, size)
    for i in range(seconds * fps):
        value = (i * 6) % 255 if varying else 60
        frame = np.full((size[1], size[0], 3), value, dtype=np.uint8)
        out.write(frame)
    out.release()


@pytest.fixture
def varying_video(tmp_path):
    path = str(tmp_path / "varying.mp4")
    _make_test_video(path, varying=True)
    return path


@pytest.fixture
def static_video(tmp_path):
    path = str(tmp_path / "static.mp4")
    _make_test_video(path, varying=False)
    return path


def test_get_video_info(varying_video):
    info = get_video_info(varying_video)
    assert info["duration_seconds"] > 0
    assert info["width"] == 160 and info["height"] == 120


def test_frame_extractor_returns_frames(varying_video):
    frames = extract_frames(varying_video, max_frames=8)
    assert len(frames) > 0
    assert "timestamp_str" in frames[0]


def test_frame_extractor_skips_near_duplicate_frames(static_video):
    frames = extract_frames(static_video, max_frames=8)
    # A static (unchanging) video should yield noticeably fewer kept frames
    # than the requested max, since near-duplicates are skipped.
    assert len(frames) < 8


def test_video_predictor_end_to_end(varying_video):
    predictor = VideoPredictor(max_frames=6)
    result = predictor.predict(varying_video)
    assert result["label"] in ("Fake", "Real")
    assert result["frame_analysis"]["total_frames_analyzed"] > 0
    assert "audio_analysis" in result
