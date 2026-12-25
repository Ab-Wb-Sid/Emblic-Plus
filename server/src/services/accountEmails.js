import { sendMail } from "./mailer.js";
import { passwordReset } from "./emailTemplates.js";

export const sendPasswordResetEmail = (to, resetUrl) => sendMail({ to, ...passwordReset({ resetUrl }) });
