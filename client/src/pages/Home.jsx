import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import ProductCard, { ProductSkeletons } from "../components/ProductCard.jsx";
import { useShop } from "../context/ShopContext.jsx";
import { api } from "../api.js";
import { money, useSeo } from "../utils.js";

function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState({ status: "idle", code: "", error: "" });

  const submit = async (e) => {
    e.preventDefault();
    setState({ status: "loading", code: "", error: "" });
    try {
      const r = await api.post("/newsletter", { email });
      setState({ status: "done", code: r.code, error: "" });
    } catch (err) {
      setState({ status: "idle", code: "", error: err.message });
    }
  };

  if (state.status === "done")
    return <p className="nl-done"><i className="fa-solid fa-envelope-circle-check" /> Thanks! Use code <strong>{state.code}</strong> for 5% off.</p>;

  return (
    <form className="newsletter__form" onSubmit={submit}>
      <input type="email" required placeholder="Your email address" aria-label="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
      <button className="btn btn-sm" disabled={state.status === "loading"}>{state.status === "loading" ? "…" : "Subscribe"}</button>
      {state.error && <p className="form-error">{state.error}</p>}
    </form>
  );
}

export default function Home() {
  useSeo("", "Emblic Plus Hair Oil — a pure blend of amla, bhringraj, coconut and sesame oils for stronger, healthier hair.");
  const { settings } = useShop();
  const [featured, setFeatured] = useState(null);
  const track = useRef();

  useEffect(() => {
    api.get("/products?limit=8").then((r) => setFeatured(r.items)).catch(() => setFeatured([]));
  }, []);

  const minPrice = featured?.length ? Math.min(...featured.map((p) => p.price)) : 1450;
  const scrollReviews = (dir) => {
    const t = track.current;
    if (t) t.scrollBy({ left: dir * (t.firstElementChild.getBoundingClientRect().width + 20), behavior: "smooth" });
  };

  return (
    <>
{/* ========== HERO ========== */}
  <section className="hero" id="home">
    <div className="container hero__inner">
      <div className="hero__content">
        <p className="eyebrow">Pure Care <span>•</span> Stronger Hair <span>•</span> Naturally</p>
        <h1>Nature's Goodness<br />for Healthier,<br /><em>Stronger Hair</em></h1>
        <p className="hero__text">
          Emblic Plus Hair Oil is a pure blend of natural oils and extracts that nourish your scalp,
          strengthen roots and promote healthy, shiny hair.
        </p>
        <div className="hero__features">
          <div className="hero__feature"><span className="icon-circle"><i className="fa-solid fa-seedling"></i></span>Nourishes<br />Scalp</div>
          <div className="hero__feature"><span className="icon-circle"><i className="fa-solid fa-fire-flame-simple"></i></span>Strengthens<br />Hair</div>
          <div className="hero__feature"><span className="icon-circle"><i className="fa-solid fa-droplet"></i></span>Promotes<br />Hair Growth</div>
        </div>
        <div className="hero__ctas">
          <Link to="/product/hair-oil-200" className="btn">Shop Now <i className="fa-solid fa-arrow-right"></i></Link>
          <span className="hero__price">from <strong>{money(minPrice)}</strong></span>
        </div>
      </div>
    </div>

    <div className="badge" aria-label="100% pure and natural">
      <svg viewBox="0 0 100 100" className="badge__ring">
        <defs><path id="circ" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" /></defs>
        <text><textPath href="#circ">100% PURE • &amp; NATURAL • 100% PURE • &amp; NATURAL •</textPath></text>
      </svg>
      <i className="fa-solid fa-leaf"></i>
    </div>

    <img src="/images/hero.jpg" alt="Emblic Plus Hair Oil bottle with fresh amla and sesame seeds" className="hero__img" />
  </section>

  {/* ========== ABOUT ========== */}
  <section className="about" id="about">
    <div className="container about__grid">
      <div className="about__img">
        <img src="/images/about.jpg" alt="Emblic Plus Hair Oil beside fresh amla fruit" loading="lazy" />
      </div>
      <div className="about__content">
        <p className="eyebrow">About Emblic Plus</p>
        <h2 className="section-title">Pure Ingredients.<br />Real Results.</h2>
        <p>
          Emblic Plus Hair Oil is crafted with carefully selected natural ingredients, combining the
          goodness of amla and powerful botanical oils to give your hair the nourishment it truly deserves.
        </p>
        <a href="#benefits" className="btn btn-sm">Learn More <i className="fa-solid fa-arrow-right"></i></a>
      </div>
      <div className="about__points">
        <div className="point"><span className="icon-circle"><i className="fa-solid fa-leaf"></i></span><div><h4>100% Natural</h4><p>No harmful chemicals</p></div></div>
        <div className="point"><span className="icon-circle"><i className="fa-solid fa-droplet"></i></span><div><h4>Gentle on Scalp</h4><p>Safe for daily use</p></div></div>
        <div className="point"><span className="icon-circle"><i className="fa-solid fa-wind"></i></span><div><h4>Suitable for All Hair Types</h4><p>Straight, wavy or curly</p></div></div>
      </div>
    </div>
  </section>

  {/* ========== BENEFITS ========== */}
  <section className="benefits" id="benefits">
    <div className="container benefits__inner">
      <div className="benefits__content">
        <p className="eyebrow">Key Benefits</p>
        <h2 className="section-title">Healthier Hair<br />from Root to Tip</h2>
        <p className="benefits__lead">Discover the natural power of Emblic Plus and experience stronger, shinier and healthier hair.</p>
        <div className="checklist">
          <span><i className="fa-solid fa-circle-check"></i>Reduces hair fall</span>
          <span><i className="fa-solid fa-circle-check"></i>Adds natural shine</span>
          <span><i className="fa-solid fa-circle-check"></i>Strengthens hair roots</span>
          <span><i className="fa-solid fa-circle-check"></i>Prevents breakage</span>
          <span><i className="fa-solid fa-circle-check"></i>Improves scalp health</span>
          <span><i className="fa-solid fa-circle-check"></i>Supports new hair growth</span>
        </div>
      </div>
      <p className="benefits__note">Pure oils.<br />Pure care.
        <svg viewBox="0 0 60 30" aria-hidden="true"><path d="M4 4 C 10 22, 30 26, 52 20" /><path d="M44 13 L52 20 L43 25" /></svg>
      </p>
    </div>
  </section>

  {/* ========== SHOP (featured) ========== */}
  <section className="featured" id="shop">
    <div className="container">
      <div className="section-head">
        <div>
          <p className="eyebrow">Shop Emblic Plus</p>
          <h2 className="section-title">Choose Your Ritual</h2>
        </div>
        <Link to="/shop" className="link-arrow">View all products <i className="fa-solid fa-arrow-right"></i></Link>
      </div>
      <div className="grid-products">{featured ? featured.map((p) => <ProductCard key={p.slug} p={p} />) : <ProductSkeletons />}</div>
    </div>
  </section>

  {/* ========== INGREDIENTS ========== */}
  <section className="ingredients" id="ingredients">
    <div className="container ingredients__grid">
      <div className="ingredients__intro">
        <p className="eyebrow">Natural Ingredients</p>
        <h2 className="section-title">The Power of Nature</h2>
        <p>A unique blend of traditional herbs and natural oils known for their hair health benefits.</p>
        <Link to="/product/hair-oil-200" className="btn btn-sm">Explore Ingredients <i className="fa-solid fa-arrow-right"></i></Link>
      </div>
      <div className="ingredients__list">
        <article className="ingredient">
          <span className="ingredient__img"><img src="/images/ing-amla.jpg" alt="Fresh amla fruit" loading="lazy" /></span>
          <h4>Amla Extract</h4><p>Rich in Vitamin C, boosts collagen &amp; strengthens hair.</p>
        </article>
        <article className="ingredient">
          <span className="ingredient__img ingredient__img--svg" style={{ background: "#5f8a3e" }}>
            <svg viewBox="0 0 80 80" aria-label="Bhringraj flower">
              <g fill="#3e6b2a"><ellipse cx="18" cy="56" rx="16" ry="6" transform="rotate(-30 18 56)"/><ellipse cx="62" cy="58" rx="16" ry="6" transform="rotate(25 62 58)"/><ellipse cx="22" cy="24" rx="14" ry="5" transform="rotate(35 22 24)"/><ellipse cx="60" cy="22" rx="14" ry="5" transform="rotate(-35 60 22)"/></g>
              <g fill="#fffdf6">
                <ellipse cx="40" cy="26" rx="4" ry="11"/><ellipse cx="40" cy="54" rx="4" ry="11"/><ellipse cx="26" cy="40" rx="11" ry="4"/><ellipse cx="54" cy="40" rx="11" ry="4"/>
                <ellipse cx="30" cy="30" rx="4" ry="11" transform="rotate(-45 30 30)"/><ellipse cx="50" cy="50" rx="4" ry="11" transform="rotate(-45 50 50)"/><ellipse cx="50" cy="30" rx="4" ry="11" transform="rotate(45 50 30)"/><ellipse cx="30" cy="50" rx="4" ry="11" transform="rotate(45 30 50)"/>
              </g>
              <circle cx="40" cy="40" r="8" fill="#e7c55a"/><circle cx="40" cy="40" r="4" fill="#c89a2c"/>
            </svg>
          </span>
          <h4>Bhringraj</h4><p>Stimulates hair growth &amp; reduces hair fall.</p>
        </article>
        <article className="ingredient">
          <span className="ingredient__img ingredient__img--svg" style={{ background: "#f3ece0" }}>
            <svg viewBox="0 0 80 80" aria-label="Coconut">
              <circle cx="46" cy="34" r="22" fill="#6b4226"/><circle cx="40" cy="27" r="2" fill="#3d2414"/><circle cx="48" cy="24" r="2" fill="#3d2414"/><circle cx="45" cy="32" r="2" fill="#3d2414"/>
              <path d="M8 46 a26 26 0 0 0 52 0 z" fill="#5a361d"/><path d="M12 46 a22 22 0 0 0 44 0 z" fill="#fffaf0"/><ellipse cx="34" cy="46" rx="26" ry="4" fill="#7a4a29"/><ellipse cx="34" cy="46" rx="22" ry="3" fill="#fdf7ea"/>
            </svg>
          </span>
          <h4>Coconut Oil</h4><p>Deeply nourishes &amp; adds natural shine.</p>
        </article>
        <article className="ingredient">
          <span className="ingredient__img"><img src="/images/ing-sesame.jpg" alt="Bowl of seeds" loading="lazy" /></span>
          <h4>Sesame Oil</h4><p>Rich in nutrients, prevents breakage.</p>
        </article>
      </div>
    </div>
  </section>

  {/* ========== REVIEWS ========== */}
  <section className="reviews" id="reviews">
    <div className="container">
      <div className="reviews__head">
        <div>
          <p className="eyebrow">What Our Customers Say</p>
          <h2 className="section-title">Real People. Real Results.</h2>
        </div>
        <div className="reviews__arrows">
          <button onClick={() => scrollReviews(-1)} aria-label="Previous review"><i className="fa-solid fa-chevron-left"></i></button>
          <button onClick={() => scrollReviews(1)} aria-label="Next review"><i className="fa-solid fa-chevron-right"></i></button>
        </div>
      </div>
      <div className="reviews__track" ref={track}>
        <article className="review">
          <span className="review__avatar">AK</span>
          <div className="review__body">
            <div className="stars"><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i></div>
            <p>"My hair fall has reduced a lot and my hair feels much stronger now. Highly recommend!"</p>
            <h5>Ayesha Khan</h5><span>Karachi</span>
          </div>
        </article>
        <article className="review">
          <span className="review__avatar">SA</span>
          <div className="review__body">
            <div className="stars"><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i></div>
            <p>"This oil has made my hair so much softer and shinier. I love the natural fragrance too!"</p>
            <h5>Sara Ahmed</h5><span>Lahore</span>
          </div>
        </article>
        <article className="review">
          <span className="review__avatar">FR</span>
          <div className="review__body">
            <div className="stars"><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i></div>
            <p>"Finally a hair oil that actually works! My scalp feels healthier and my hair grows faster."</p>
            <h5>Fatima Rizvi</h5><span>Islamabad</span>
          </div>
        </article>
        <article className="review">
          <span className="review__avatar">HM</span>
          <div className="review__body">
            <div className="stars"><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-regular fa-star"></i></div>
            <p>"Bought the family pack for my mother and sisters. Lovely light texture, doesn't feel greasy."</p>
            <h5>Hina Malik</h5><span>Faisalabad</span>
          </div>
        </article>
      </div>
    </div>
  </section>

  {/* ========== CTA ========== */}
  <section className="cta">
    <div className="container cta__inner">
      <div className="cta__text">
        <p className="eyebrow">Natural Care. Lasting Beauty.</p>
        <h2>Give Your Hair the<br />Care It Deserves</h2>
      </div>
      <Link to="/shop" className="btn btn-light btn-sm">Shop Now <i className="fa-solid fa-arrow-right"></i></Link>
      <div className="cta__perk"><i className="fa-solid fa-truck-fast"></i><p><strong>Free Shipping</strong><br />on orders above {money(settings.freeShippingAt)}</p></div>
      <div className="cta__perk"><i className="fa-solid fa-shield-halved"></i><p><strong>Secure Payments</strong><br />100% safe &amp; reliable</p></div>
    </div>
  </section>

  {/* ========== NEWSLETTER ========== */}
  <section className="newsletter">
    <div className="container newsletter__inner">
      <div>
        <h3>Join the Emblic circle</h3>
        <p className="muted small">Hair-care tips and early access to offers. Get 5% off your first order.</p>
      </div>
      <NewsletterForm />
    </div>
  </section>

      </>
  );
}
