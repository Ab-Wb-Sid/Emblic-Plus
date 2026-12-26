/** Rating as five text stars; the filled layer is clipped to the exact score. */
export default function Stars({ rating = 0, children }) {
  return (
    <span className="stars">
      <span className="stars__row" role="img" aria-label={`${rating} out of 5`}>
        <span className="stars__off">★★★★★</span>
        <span className="stars__on" style={{ width: `${(rating / 5) * 100}%` }}>★★★★★</span>
      </span>
      {children}
    </span>
  );
}
