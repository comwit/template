import { fn } from "storybook/test";
export const requestPayment = fn(async () => {
  throw new Error("스토리북에서 테스트 결제 요청을 확인했습니다.");
});
function mount({ selector }: { selector: string }, agreement = false) {
  const root = document.querySelector(selector);
  if (!root) throw new Error("결제 영역을 찾을 수 없습니다.");
  const label = document.createElement("label");
  const input = document.createElement("input");
  input.type = agreement ? "checkbox" : "radio";
  input.checked = !agreement;
  label.append(
    input,
    agreement ? " 예시 필수 결제 약관 동의" : " 예시 카드 결제",
  );
  root.append(label);
  return {
    on: (_: string, cb: (status: { agreedRequiredTerms: boolean }) => void) => {
      input.onchange = () => cb({ agreedRequiredTerms: input.checked });
    },
    destroy: async () => label.remove(),
  };
}
export const loadTossPayments = fn(async () => ({
  widgets: () => ({
    setAmount: async () => {},
    renderPaymentMethods: async (slot: { selector: string }) => mount(slot),
    renderAgreement: async (slot: { selector: string }) => mount(slot, true),
    requestPayment,
  }),
}));
export function resetPaymentMocks() {
  requestPayment.mockReset();
  loadTossPayments.mockReset();
}
