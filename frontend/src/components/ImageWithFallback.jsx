import { useEffect, useState } from "react";
import { FALLBACK_BACKDROP_SVG, FALLBACK_POSTER_SVG } from "../assets/fallbackPoster";

const ImageWithFallback = ({
  src,
  alt,
  variant = "poster",
  className = "",
  loading = "lazy",
  fetchPriority,
}) => {
  const fallback = variant === "backdrop" ? FALLBACK_BACKDROP_SVG : FALLBACK_POSTER_SVG;
  const [imgSrc, setImgSrc] = useState(src || fallback);

  useEffect(() => {
    setImgSrc(src || fallback);
  }, [src, fallback]);

  const handleError = () => {
    if (imgSrc !== fallback) {
      setImgSrc(fallback);
    }
  };

  return (
    <img
      src={imgSrc}
      alt={alt}
      className={className}
      loading={loading}
      {...(fetchPriority ? { fetchpriority: fetchPriority } : {})}
      referrerPolicy="no-referrer"
      onError={handleError}
    />
  );
};

export default ImageWithFallback;
