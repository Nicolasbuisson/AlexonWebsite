import "./productionsCarouselCard.css";
import Image from "next/image";
import Link from "next/link";
import { ViewfinderFrame } from "../viewfinderFrame/viewfinderFrame";

interface ProductionsCarouselCardProps {
  title: string;
  route: string;
  imageSrc?: string;
  logoImageSrc: string;
  client: string;
  videoSrc?: string;
}

export const ProductionsCarouselCard = (
  props: ProductionsCarouselCardProps
) => {
  const { title, route, imageSrc, logoImageSrc, client, videoSrc } = props;

  return (
    <Link
      href={`/productions/${route}`}
      className="production-carousel-card viewfinder-frame-host"
      onClick={() => window.scrollTo(0, 0)}
    >
      {videoSrc ? (
        <video
          src={videoSrc}
          muted
          autoPlay
          loop
          playsInline
          className="production-carousel-card-video"
        ></video>
      ) : imageSrc ? (
        <Image
          src={imageSrc}
          alt={`${title} production cover`}
          fill
          className="production-carousel-card-img"
        />
      ) : (
        <></>
      )}

      {logoImageSrc ? (
        <Image
          src={logoImageSrc}
          alt={`client logo for ${client}`}
          className="production-carousel-card-logo"
          fill
          style={{ inset: "50%" }}
        />
      ) : (
        <></>
      )}

      <ViewfinderFrame />
    </Link>
  );
};
