import React, { useEffect, useRef, useState } from 'react';
import { initDetector, getDetector } from './PoseDetector';
import './App.css';

function App() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [kneeAngle, setKneeAngle] = useState(0);

  useEffect(() => {
    const setup = async () => {
      await initDetector();
      await setupCamera();
      if (canvasRef.current) {
        canvasRef.current.width = 640;
        canvasRef.current.height = 480;
      }
      runDetection(); 
    };
    setup();
  }, []);

  const setupCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        return new Promise((resolve) => {
          videoRef.current.onloadedmetadata = () => resolve(videoRef.current);
        });
      }
    } catch (err) {
      console.error("Camera access denied:", err);
    }
  };

  const calculateKneeAngle = (keypoints) => {
    const hip = keypoints[11];
    const knee = keypoints[13];
    const ankle = keypoints[15];
    if (hip?.score > 0.3 && knee?.score > 0.3 && ankle?.score > 0.3) {
      const radians = Math.atan2(ankle.y - knee.y, ankle.x - knee.x) -
                      Math.atan2(hip.y - knee.y, hip.x - knee.x);
      let angle = Math.abs((radians * 180.0) / Math.PI);
      if (angle > 180.0) angle = 360 - angle;
      return angle;
    }
    return null;
  };

  const runDetection = async () => {
    const detector = getDetector();
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (detector && video?.readyState === 4 && canvas) {
      const ctx = canvas.getContext('2d');
      const poses = await detector.estimatePoses(video);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (poses.length > 0) {
        const keypoints = poses[0].keypoints;
        keypoints.forEach(kp => {
          if (kp.score > 0.3) {
            ctx.beginPath();
            ctx.arc(kp.x, kp.y, 5, 0, 2 * Math.PI);
            ctx.fillStyle = '#00FF00';
            ctx.fill();
          }
        });
        const angle = calculateKneeAngle(keypoints);
        if (angle) setKneeAngle(Math.round(angle));
      }
    }
    requestAnimationFrame(runDetection);
  };

  return (
    <div className="container">
      <h1 className="title">AI Fitness Trainer</h1>
      <div className="display-card">
        <p className="angle-text">Knee Angle: {kneeAngle}°</p>
      </div>
      <div className="video-stack">
        <video ref={videoRef} autoPlay playsInline muted className="video-feed" />
        <canvas ref={canvasRef} className="overlay-canvas" />
      </div>
    </div>
  );
}

export default App;