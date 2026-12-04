import logo from "../assets/kulas-design-logo.png";

export default function LoadingScreen({ visible = true }) {
  return (
    <div
      className={`page-loading${visible ? " is-visible" : " is-hidden"}`}
      role={visible ? "status" : undefined}
      aria-live={visible ? "polite" : undefined}
      aria-hidden={!visible}
    >
      <img src={logo} alt="" className="page-loading-logo" />
      <p className="page-loading-title">3D by KD</p>
      <span className="page-loading-caption">Loading the collection</span>
      <span className="page-loading-track" aria-hidden="true">
        <span />
      </span>
    </div>
  );
}
