import { useState } from "react";
import Modal from "./Modal.jsx";
import { formatPrice, hasExactPrice } from "../data/products.js";
import { MESSENGER_URL } from "../data/contact.js";

export default function ProductMessageModal({ product, onClose }) {
  const [copyStatus, setCopyStatus] = useState("");
  const priceDetails = hasExactPrice(product.price)
    ? `from ${formatPrice(product.price)}`
    : "Quote on request";
  const message =
    `Hi Kulas Design! I'm interested in ${product.name} (${priceDetails}). ` +
    "Is it available? Please share the options, production time, and delivery details.";

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message);
      setCopyStatus("Message copied. Paste it into the Messenger chat.");
    } catch (error) {
      setCopyStatus(
        `Couldn't copy the message automatically (${error.message}). Select the text above and copy it.`,
      );
    }
  }

  return (
    <Modal
      className="product-message-dialog"
      labelId="product-message-title"
      onClose={onClose}
    >
      <div className="dialog-top">
        <div>
          <div className="eyebrow">MESSAGE THE STUDIO</div>
          <h2 id="product-message-title">Ask about {product.name}</h2>
        </div>
        <button className="icon-button" type="button" onClick={onClose} aria-label="Close message dialog">×</button>
      </div>
      <p className="product-message-help">
        Send a direct message to ask about this product. Availability and delivery details will be confirmed by the studio.
      </p>
      <label className="product-message-label" htmlFor="product-order-message">Suggested message</label>
      <textarea
        id="product-order-message"
        className="product-message-text"
        readOnly
        rows="4"
        value={message}
        onFocus={(event) => event.currentTarget.select()}
      />
      {copyStatus && <p className="product-message-status" role="status">{copyStatus}</p>}
      <div className="product-message-actions">
        <button className="button button-outline" type="button" onClick={copyMessage}>
          Copy message
        </button>
        <a
          className="button button-dark"
          href={MESSENGER_URL}
          target="_blank"
          rel="noreferrer"
        >
          Open Messenger <span aria-hidden="true">↗</span>
        </a>
      </div>
    </Modal>
  );
}
