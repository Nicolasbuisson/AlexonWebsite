import "./shortformWhoWeHelp.css";

const items = [
  {
    title: "Personal brands",
    video:
      "https://d128kbp85lo7cj.cloudfront.net/shortform/AlexParentsAdvice.webm",
    description: (
      <>
        Content that puts your voice front and center, building{" "}
        <span className="shortform-who-we-help-highlight hero-paragraph-italic">
          trust
        </span>{" "}
        and turning viewers into a loyal following.
      </>
    ),
  },
  {
    title: "Festivals",
    video:
      "https://d128kbp85lo7cj.cloudfront.net/shortform/Montgolfieeres.webm",
    description: (
      <>
        Trailers that build{" "}
        <span className="shortform-who-we-help-highlight hero-paragraph-italic">
          hype
        </span>{" "}
        before your event and keep the energy alive long after it ends.
      </>
    ),
  },
  {
    title: "Products & services",
    video: "https://d128kbp85lo7cj.cloudfront.net/shortform/Weekenders.webm",
    description: (
      <>
        Scroll-stopping ads that show off what you offer and give your audience
        a reason to{" "}
        <span className="shortform-who-we-help-highlight hero-paragraph-italic">
          buy
        </span>
        .
      </>
    ),
  },
  {
    title: "Conferences",
    video: "https://d128kbp85lo7cj.cloudfront.net/shortform/DavidTso.webm",
    description: (
      <>
        Speaker highlights and event coverage that{" "}
        <span className="shortform-who-we-help-highlight hero-paragraph-italic">
          extend
        </span>{" "}
        the reach of your conference far beyond the room.
      </>
    ),
  },
];

export const ShortformWhoWeHelp = () => {
  return (
    <section className="shortform-who-we-help-section">
      <h2>
        Tailored to <span>your needs</span>
      </h2>
      <div className="shortform-who-we-help-grid">
        {items.map((item) => (
          <article className="shortform-who-we-help-item" key={item.title}>
            <video src={item.video} muted autoPlay loop playsInline></video>
            <div className="shortform-who-we-help-item-text">
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </div>
          </article>
        ))}
      </div>
      <p className="shortform-who-we-help-section-description">
        We create content that will resonate with your{" "}
        <span className="shortform-who-we-help-highlight hero-paragraph-italic">
          target audience
        </span>{" "}
        no matter what your business is
      </p>
    </section>
  );
};
