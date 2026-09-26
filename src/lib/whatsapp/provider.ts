export interface WhatsAppSendResult {
  id: string;
}

export interface WhatsAppProvider {
  readonly name: "mock" | "meta";
  sendMessage(toWhatsAppNumber: string, text: string): Promise<WhatsAppSendResult>;
}
