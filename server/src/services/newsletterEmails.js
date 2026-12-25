import { env } from "../config/env.js";
import { sendMail } from "./mailer.js";
import { welcomeCode } from "./emailTemplates.js";

export const WELCOME_CODE = "WELCOME5";

/** @returns {Promise<boolean>} true if the message was handed to the SMTP server */
export const sendWelcomeCodeEmail = (to) => sendMail({ to, ...welcomeCode({ code: WELCOME_CODE, shopUrl: env.shopUrl }) });
