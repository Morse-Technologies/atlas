import type { SetupInput } from "@/lib/api";
import { isEmail } from "@/lib/format";
import { MIN_PASSWORD_LENGTH } from "./passwords";

export type SetupForm = {
  account: SetupInput;
  kind: "folder" | "upload";
  folder: string;
  files: File[];
  check: "idle" | "checking" | "ok" | "failed";
  checkDetail: string;
  totpUri: string;
};

export const EMPTY_FORM: SetupForm = { account: { orgName: "", name: "", email: "", password: "" }, kind: "folder", folder: "", files: [], check: "idle", checkDetail: "", totpUri: "" };

export const accountOk = ({ orgName, name, email, password }: SetupInput) =>
  !!orgName.trim() && !!name.trim() && isEmail(email) && password.length >= MIN_PASSWORD_LENGTH;

/** The last step can finish once the folder was checked or at least one file was chosen. */
export const readyToFinish = (form: SetupForm) => (form.kind === "folder" ? form.check === "ok" : form.files.length > 0);
