export type Msg91SendOtpResp = {
  type: "success" | "error"
  message?: string
  request_id?: string
}

export type Msg91VerifyOtpResp = {
  type: "success" | "error"
  message?: string
}