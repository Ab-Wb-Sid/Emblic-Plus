// Content for /privacy, /terms and /returns.
// OWNER: the numbers in POLICY below drive the wording on all three pages. Change them to match what you really do,
// then have a lawyer review the final text before launch.
//
// Inline markup inside any string:  **bold**   and   [link text](/path | https://… | mailto:…)

export const POLICY = {
  brand: "Emblic Plus",
  updated: "31 December 2026",
  reportDays: 7, // days after delivery to report a damaged, defective or wrong item
  sealedReturnDays: 7, // days after delivery to return an unopened, sealed product
  replyDays: "1 to 2 working days", // how fast we answer a return request
  refundDays: "7 to 10 working days", // time to refund once the return is received and checked
  dispatchDays: "2 to 4 working days", // dispatch after we confirm the order
  address: "", // optional: your registered business address, shown on the policy pages if filled in
};

const P = (text) => ({ p: text });
const UL = (items) => ({ ul: items });
const NOTE = (text) => ({ note: text });

/** @param {{money:(n:number)=>string, settings:{shippingFee:number, freeShippingAt:number}}} ctx */
export function getLegal(doc, ctx) {
  const { money, settings } = ctx;
  const ship = `${money(settings.shippingFee)} per order, and free on orders of ${money(settings.freeShippingAt)} or more`;
  const B = POLICY.brand;

  const DOCS = {
    /* ===================== PRIVACY ===================== */
    privacy: {
      title: "Privacy Policy",
      subtitle: "What we collect, why we collect it, and the choices you have.",
      intro: `${B} respects your privacy. This policy explains what personal information we collect when you browse or shop on this website, how we use it, who we share it with, and how you can contact us about it. It applies to this website only.`,
      sections: [
        {
          id: "collect", title: "Information we collect",
          blocks: [
            P("We collect only what we need to run the shop:"),
            UL([
              "**When you place an order:** your name, mobile number, delivery address, city, postal code (optional), email (optional), any delivery notes you write, the items you ordered and your chosen payment method.",
              "**When you upload a payment screenshot:** the image and anything visible in it, such as your account name or number. Only our staff can open it, and we use it only to check your payment.",
              "**When you create an account:** your name, email address, password, and optionally your phone number and a saved address. Your password is stored in scrambled (hashed) form, so we cannot read it.",
              "**When you subscribe to our newsletter:** your email address.",
              "**When you write a review:** your rating, your comment and your account name.",
              "**When you track an order:** the order number and phone number you enter, used only to find your order.",
              "**Technical data:** standard server logs record details such as your IP address, browser type and the pages requested. We use them to keep the site secure and working.",
            ]),
            P("We do not ask for, and this website does not collect, your card number or online banking password."),
          ],
        },
        {
          id: "use", title: "How we use your information",
          blocks: [UL([
            "To process, confirm (including by phone call), pack, deliver and track your order.",
            "To contact you about your order, for example if an item is out of stock or a delivery address needs clarifying.",
            "To manage your account, saved address and order history.",
            "To handle returns, refunds, complaints and questions.",
            "To send newsletters and offers, only if you subscribed. You can ask us to stop at any time.",
            "To detect and prevent fraud, abuse and security problems, and to meet legal, tax and accounting obligations.",
          ])],
        },
        {
          id: "cookies", title: "Cookies and similar technologies",
          blocks: [
            P("This website uses the following:"),
            UL([
              "**Login cookie:** if you log in, a secure cookie keeps you signed in for up to 7 days. It cannot be read by scripts on the page.",
              "**Cart storage:** your cart is saved in your browser's local storage so it is still there when you return. It stays on your device.",
              "**Google Analytics cookies:** these show us how visitors find and use the shop: pages viewed, products added to the cart and orders placed, along with your device type and approximate location. We do not send Google your name, phone number, email or address, and we do not use this for personalised advertising.",
            ]),
            P("We do not use advertising cookies. If that changes, we will update this policy first. To opt out of Google Analytics, block cookies in your browser or install Google's opt-out add-on from tools.google.com/dlpage/gaoptout. You can clear cookies and site data in your browser settings at any time, but you will then be logged out and your cart will be emptied."),
          ],
        },
        {
          id: "sharing", title: "Who we share your information with",
          blocks: [
            P("We do not sell your personal information. We share it only with people who need it to serve you:"),
            UL([
              "**Delivery partners:** your name, phone number and address, so they can deliver your parcel.",
              "**Service providers:** companies that host this website and store its data (such as cloud hosting, database and image storage providers). They may process data on servers outside Pakistan.",
              "**Payment providers:** if you pay by bank transfer, JazzCash or Easypaisa, that payment happens through your bank or wallet, and we see only the details needed to match the payment to your order.",
              "**Authorities:** where the law requires it, or to protect our rights and prevent fraud.",
            ]),
          ],
        },
        {
          id: "keep", title: "How long we keep it",
          blocks: [UL([
            "**Order records, including payment screenshots:** as long as needed for accounting, tax and legal purposes, and to handle returns and complaints.",
            "**Account details:** until you ask us to delete your account.",
            "**Newsletter email:** until you unsubscribe.",
          ])],
        },
        {
          id: "rights", title: "Your choices and rights",
          blocks: [
            P("You can ask us to:"),
            UL([
              "tell you what personal information we hold about you,",
              "correct information that is wrong (you can also edit your details in your account),",
              "delete your account and personal information, except records we must keep by law,",
              "stop sending you marketing messages.",
            ]),
            P("Contact us using the details at the bottom of this page and we will respond as soon as reasonably possible."),
          ],
        },
        {
          id: "security", title: "How we protect it",
          blocks: [P("Passwords are hashed, login cookies are protected from scripts, access to our admin system is restricted to authorised staff, and requests are checked and rate-limited to block abuse. No website can promise perfect security, so please choose a strong password and keep it private.")],
        },
        {
          id: "third", title: "Third-party services and links",
          blocks: [P("We use Google Analytics to measure visits, so Google processes the usage information described under cookies above. Our ingredient pages link to scientific articles and other websites. We are not responsible for their privacy practices.")],
        },
        {
          id: "children", title: "Children",
          blocks: [P(`${B} is not directed at children under 18. Please do not place orders or create an account if you are under 18 without a parent or guardian.`)],
        },
        {
          id: "changes", title: "Changes to this policy",
          blocks: [P(`We may update this policy from time to time. The date at the top shows when it was last changed. If we make important changes we will make that clear on the website.`)],
        },
      ],
    },

    /* ===================== TERMS ===================== */
    terms: {
      title: "Terms & Conditions",
      subtitle: "The rules for using this website and buying from us.",
      intro: `Welcome to ${B}. By browsing this website or placing an order, you agree to these terms, our [Privacy Policy](/privacy) and our [Returns & Refunds Policy](/returns). If you do not agree, please do not use the site.`,
      sections: [
        {
          id: "who", title: "Who can use this site",
          blocks: [P("You must be at least 18, or use the site with the involvement of a parent or guardian. You agree to give accurate information when you order or create an account.")],
        },
        {
          id: "products", title: "Our products and health information",
          blocks: [
            P("We try to describe and photograph our products accurately. Because our oil is made from natural ingredients, colour, scent and thickness can vary slightly between batches, and the pictures on screen may differ a little from the real product."),
            P("The ingredient pages and any other information on this website are for general education about traditional ingredients and published research on them. They are not medical advice, and they do not promise any particular result. Results vary from person to person."),
            NOTE("Our oil contains natural ingredients that can cause reactions in some people. Read the ingredient list, do a patch test before first use, stop using it if irritation occurs, and speak to a doctor about sudden or severe hair loss, scalp conditions, allergies or pregnancy."),
          ],
        },
        {
          id: "prices", title: "Prices and availability",
          blocks: [
            P("All prices are in Pakistani Rupees (PKR). Prices and offers can change without notice, but the price shown when you place your order is the price you pay for that order."),
            P("Stock is limited. If we make a pricing or description error, or an item is out of stock, we may cancel or adjust your order and will refund anything you have already paid."),
          ],
        },
        {
          id: "orders", title: "Placing an order",
          blocks: [
            P("Placing an order is an offer to buy. We accept it when we confirm it, which we usually do by calling the phone number you provided. You may be asked to confirm your address or order details."),
            P("We may decline or cancel an order, for example if we cannot reach you, the item is out of stock, delivery is not possible to your address, or we suspect fraud or misuse. We will tell you, and refund any payment you have already made."),
          ],
        },
        {
          id: "payment", title: "Payment",
          blocks: [
            UL([
              "**Cash on Delivery:** you pay the courier when the parcel arrives.",
              "**Bank transfer, JazzCash or Easypaisa:** the account details are shown after you place your order. You can upload your payment screenshot on the order page. A screenshot alone is not proof of payment: your order ships once we have confirmed that the money arrived.",
            ]),
            P("We do not collect card details on this website."),
          ],
        },
        {
          id: "delivery", title: "Delivery",
          blocks: [
            P(`Delivery charges are ${ship}. These amounts can change, and the amount shown at checkout is the amount charged.`),
            P(`We aim to dispatch orders within ${POLICY.dispatchDays} of confirming them. Delivery times depend on the courier and your location, so any date we give is an estimate, not a guarantee.`),
            P("Please make sure someone can receive the parcel and that your phone is reachable. If delivery fails because of a wrong address, an unreachable phone, or repeated refusal to accept the parcel, we may cancel the order and may ask for prepayment on future orders."),
          ],
        },
        {
          id: "returns", title: "Returns, refunds and cancellations",
          blocks: [P("These are covered in our [Returns & Refunds Policy](/returns), which forms part of these terms.")],
        },
        {
          id: "coupons", title: "Coupons and offers",
          blocks: [P("Coupon codes are limited to one per order, may have a minimum spend, an expiry date and a usage limit, and cannot be exchanged for cash. We may withdraw a coupon that is misused.")],
        },
        {
          id: "account", title: "Your account",
          blocks: [P("You are responsible for keeping your password private and for activity on your account. Tell us promptly if you think someone else has used it. We may suspend an account that is used for fraud or abuse.")],
        },
        {
          id: "reviews", title: "Reviews and content you submit",
          blocks: [P(`Reviews are checked before they appear. Please keep them honest, relevant and respectful. By submitting a review you allow ${B} to display it on this website. We may edit or remove reviews that are unlawful, abusive, misleading or off-topic.`)],
        },
        {
          id: "ip", title: "Intellectual property",
          blocks: [P(`The ${B} name, logo, text, images and design belong to us or are used with permission. You may view and print pages for personal use, but you may not copy, resell or reuse our content without written permission.`)],
        },
        {
          id: "use", title: "Acceptable use",
          blocks: [P("Do not misuse this website. For example, do not try to break or probe its security, use bots or scrapers to overload it, place orders with false information, or interfere with other customers' use. Unauthorised access or interference may be an offence under the laws of Pakistan.")],
        },
        {
          id: "liability", title: "Our responsibility",
          blocks: [
            P("We take care to supply products as described and of satisfactory quality. To the extent the law allows, we are not liable for indirect or consequential losses, or for loss caused by events outside our control such as courier delays, strikes, weather or internet failures."),
            P("Nothing in these terms limits your rights under applicable consumer protection law, or any liability that cannot legally be limited."),
          ],
        },
        {
          id: "law", title: "Governing law and complaints",
          blocks: [P("These terms are governed by the laws of Pakistan. If you have a problem, please contact us first so we can try to fix it quickly. This does not affect your right to approach the courts or consumer protection authorities that have jurisdiction.")],
        },
        {
          id: "changes", title: "Changes to these terms",
          blocks: [P("We may update these terms from time to time. The version on the website when you place an order is the one that applies to that order.")],
        },
      ],
    },

    /* ===================== RETURNS ===================== */
    returns: {
      title: "Returns & Refunds",
      subtitle: "Simple, fair rules if something is wrong with your order.",
      intro: `We want you to be happy with every bottle. Because hair oil is a personal-care product, we handle returns a little differently for hygiene and safety reasons. Here is exactly what we cover.`,
      glance: [
        { title: `${POLICY.reportDays} days`, text: "to report a damaged, defective or wrong item" },
        { title: `${POLICY.sealedReturnDays} days`, text: "to return an unopened, sealed product" },
        { title: POLICY.refundDays, text: "to refund once we receive and check the return" },
      ],
      sections: [
        {
          id: "covered", title: "What we will fix",
          blocks: [
            P(`Tell us within **${POLICY.reportDays} days of delivery** if your order arrives:`),
            UL(["damaged, leaking or with a broken seal,", "not what you ordered, or with items missing,", "defective or not as described."]),
            P("We will send a replacement or give you a refund, whichever you prefer, and we will pay the return delivery cost if one is needed."),
          ],
        },
        {
          id: "sealed", title: "Changed your mind",
          blocks: [
            P(`You may return an **unopened product with its seal and packaging intact** within **${POLICY.sealedReturnDays} days of delivery**. For hygiene reasons, we cannot accept returns of products that have been opened or used.`),
            P("For change-of-mind returns, you pay the cost of sending the item back. We refund the product price, and the original delivery charge is not refunded."),
          ],
        },
        {
          id: "notcovered", title: "What we cannot take back",
          blocks: [UL([
            "products that have been opened, used, or have a broken seal (unless damaged or defective on arrival),",
            "products returned without their original packaging,",
            "damage caused by misuse, accident or incorrect storage after delivery,",
            "requests made after the time limits above.",
          ])],
        },
        {
          id: "how", title: "How to start a return",
          blocks: [
            UL([
              "**Contact us** using the details at the bottom of this page, with your order number and the phone number used on the order.",
              "**Send photos** of the product, the label and the outer packaging. For damaged or wrong items, a short unboxing video is very helpful.",
              `**Wait for our reply.** We answer within ${POLICY.replyDays} and tell you whether we are sending a replacement or arranging a return.`,
              "**Send the item back** only after we confirm, using the address and method we give you. Pack it securely.",
            ]),
            NOTE("Cash on Delivery tip: check the parcel when it arrives. If it is visibly damaged or leaking, tell the rider and message us straight away with photos."),
          ],
        },
        {
          id: "refunds", title: "Refunds",
          blocks: [
            P(`Once we receive and check your return, we process the refund within **${POLICY.refundDays}**. We will tell you when it is sent.`),
            UL([
              "**Paid by bank transfer, JazzCash or Easypaisa:** we refund to the account or wallet you paid from.",
              "**Cash on Delivery:** we refund by bank transfer, JazzCash or Easypaisa. We will ask for your account or wallet details.",
              "**Our mistake** (damaged, defective or wrong item): the full amount including delivery charges.",
            ]),
          ],
        },
        {
          id: "cancel", title: "Cancelling an order",
          blocks: [
            P("You can cancel for free before your order is dispatched. Contact us as soon as possible with your order number. Any payment already made will be refunded."),
            P("If the parcel has already been dispatched, you can refuse it at the door. Please tell us too. Repeated refusal of Cash on Delivery parcels may lead us to require prepayment on future orders."),
          ],
        },
        {
          id: "reaction", title: "Reactions and product concerns",
          blocks: [
            P("If a product irritates your skin or scalp, stop using it, wash the area with water, and see a doctor if symptoms continue. Please also contact us with your order number and a photo of the batch label. We take every report seriously and will work with you on a fair resolution, such as a replacement or refund."),
          ],
        },
      ],
    },
  };

  return DOCS[doc] || null;
}

export const LEGAL_LINKS = [
  ["/privacy", "Privacy Policy"],
  ["/terms", "Terms & Conditions"],
  ["/returns", "Returns & Refunds"],
];
