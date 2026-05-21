import React from "react";
import "./animatedMascot.css";

export type MascotStatus = "idle" | "typing" | "hide";

interface AnimatedMascotProps {
  status: MascotStatus;
}

export default function AnimatedMascot({ status }: AnimatedMascotProps) {
  return (
    <div className={`mascot-wrapper ${status}`}>
      <div className="mascot-head">
        <div className="mascot-ear left"></div>
        <div className="mascot-ear right"></div>
        
        <div className="mascot-face">
          <div className="mascot-eye left">
            <div className="pupil"></div>
          </div>
          <div className="mascot-eye right">
            <div className="pupil"></div>
          </div>
          <div className="mascot-blush left"></div>
          <div className="mascot-blush right"></div>
          <div className="mascot-nose"></div>
          <div className="mascot-mouth"></div>
        </div>
      </div>
      
      <div className="mascot-paws">
        <div className="mascot-paw left"></div>
        <div className="mascot-paw right"></div>
      </div>
    </div>
  );
}
