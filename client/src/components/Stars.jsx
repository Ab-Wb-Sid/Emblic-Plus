export default function Stars({ rating = 0, children }) {
  return (
    <div className="stars" aria-label={`${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <i key={i} className={rating >= i ? "fa-solid fa-star" : rating >= i - 0.5 ? "fa-solid fa-star-half-stroke" : "fa-regular fa-star"} />
      ))}
      {children}
    </div>
  );
}
