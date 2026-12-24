import mongoose from "mongoose";

const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } });

/**
 * Atomic counter used for order numbers (EP-000123).
 * Two requests can race to create the very first counter document; the loser gets a duplicate-key
 * error, so we simply retry (the document exists by then and the $inc succeeds).
 */
counterSchema.statics.next = async function (name) {
  for (let attempt = 0; ; attempt++) {
    try {
      const doc = await this.findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { returnDocument: "after", upsert: true });
      return doc.seq;
    } catch (err) {
      if (err?.code !== 11000 || attempt >= 4) throw err;
    }
  }
};

export default mongoose.model("Counter", counterSchema);
