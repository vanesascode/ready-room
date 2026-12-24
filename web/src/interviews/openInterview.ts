export function openInterview(id: string) {
  window.location.assign(`/?entrevista=${encodeURIComponent(id)}`);
}
