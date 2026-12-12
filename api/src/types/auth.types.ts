export interface ILgpdConsentInput {
  acceptedTerms?: boolean;
  acceptedPrivacy?: boolean;
  acceptedHealthData?: boolean;
  termsVersion?: string;
  privacyVersion?: string;
}

export interface IRegisterData extends ILgpdConsentInput {
  name: string;
  email: string;
  phoneWhats: string;
  password?: string;
}

export interface ILoginData {
  email: string;
}
export interface IAcceptInviteData extends ILgpdConsentInput {
  token: string;
  name: string;
  email: string;
  phoneWhats: string;
  password: string;
}
