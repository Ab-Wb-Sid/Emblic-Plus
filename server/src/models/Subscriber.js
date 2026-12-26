import mongoose from "mongoose";

const subscriberSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    brevoSyncedAt: { type: Date, default: null }, // set once added to the Brevo list
    codeSentAt: { type: Date, default: null } // set once the welcome code has been emailed
  },
  { timestamps: true }
);

export default mongoose.model("Subscriber", subscriberSchema);
