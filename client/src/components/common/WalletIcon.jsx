// Font Awesome "fa-solid fa-wallet" (Font Awesome Free, icons CC BY 4.0 — https://fontawesome.com/license/free).
export const WALLET_PATH = 'M64 32C28.7 32 0 60.7 0 96V416c0 35.3 28.7 64 64 64H448c35.3 0 64-28.7 64-64V192c0-35.3-28.7-64-64-64H80c-8.8 0-16-7.2-16-16s7.2-16 16-16H448c17.7 0 32-14.3 32-32s-14.3-32-32-32H64zM416 272a32 32 0 1 1 0 64 32 32 0 1 1 0-64z';

export default function WalletIcon({ size = '1em' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" fill="currentColor" aria-hidden="true">
      <path d={WALLET_PATH} />
    </svg>
  );
}
