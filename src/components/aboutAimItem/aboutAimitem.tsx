import Image from "next/image";
import { CSSProperties } from "react";
import "./aboutAimItem.css";

export interface IAboutAimItemProps {
  heading: string;
  title: string;
  description: string;
  imgSrc: string;
}

interface IProps extends IAboutAimItemProps {
  style?: CSSProperties;
  reversed?: boolean;
}

export const AboutAimItem = (props: IProps) => {
  const { heading, title, description, imgSrc, style, reversed } = props;
  return (
    <div
      className={`about-aim-item-wrapper ${reversed ? "about-aim-item-reversed" : ""}`}
      style={style}
    >
      <div className="about-aim-item-text">
        <span className="about-aim-item-heading">{heading}</span>
        <span className="about-aim-item-title">{title}</span>
        <span className="about-aim-item-description">{description}</span>
      </div>
      <Image
        className="about-aim-item-image"
        src={imgSrc}
        width={533}
        height={800}
        alt=""
        aria-hidden
      />
    </div>
  );
};
