import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema({
  key: { type: String, default: "main", unique: true },
  shippingFee: { type: Number, default: 250 },
  freeShippingAt: { type: Number, default: 3000 },
  lowStockThreshold: { type: Number, default: 5 },
  whatsapp: { type: String, default: "" }, // international format, digits only, e.g. 923001234567
  contactEmail: { type: String, default: "" },
  bank: {
    bankName: { type: String, default: "" },
    accountTitle: { type: String, default: "" },
    accountNumber: { type: String, default: "" },
    iban: { type: String, default: "" },
    jazzcash: { type: String, default: "" },
    easypaisa: { type: String, default: "" }
  }
});

settingsSchema.statics.get = async function () {
  return (await this.findOne({ key: "main" })) || (await this.create({ key: "main" }));
};

export default mongoose.model("Settings", settingsSchema);
