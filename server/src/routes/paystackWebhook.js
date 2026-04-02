import { verifyWebhookSignature, finalizePaystackReference } from "../services/paystackService.js";

export default function paystackWebhook(req, res) {
  const sig = req.headers["x-paystack-signature"];
  const raw = req.body;
  if (!Buffer.isBuffer(raw) || !verifyWebhookSignature(raw, sig)) {
    return res.sendStatus(400);
  }

  let event;
  try {
    event = JSON.parse(raw.toString("utf8"));
  } catch {
    return res.sendStatus(400);
  }

  if (event.event === "charge.success" && event.data?.reference) {
    finalizePaystackReference(event.data.reference).catch((e) =>
      console.error("Paystack webhook finalize:", e)
    );
  }

  res.sendStatus(200);
}
