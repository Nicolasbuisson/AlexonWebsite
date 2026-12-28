import "./viewfinderFrame.css";

// Viewfinder brackets, same as the home hero but without the crosshair.
// Render inside a positioned card that has the `viewfinder-frame-host` class,
// On hover, the card's own CSS scales its media to --frame-media-scale and
// reveals `.viewfinder-frame` with opacity: 1 and transform: scale(1).
export const ViewfinderFrame = () => {
  return (
    <span className="viewfinder-frame" aria-hidden="true">
      <span className="viewfinder-frame-corner top-left"></span>
      <span className="viewfinder-frame-corner top-right"></span>
      <span className="viewfinder-frame-corner bottom-left"></span>
      <span className="viewfinder-frame-corner bottom-right"></span>
    </span>
  );
};
