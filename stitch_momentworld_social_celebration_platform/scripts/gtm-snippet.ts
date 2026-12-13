const GOOGLE_TAG_MANAGER_ID = /^GTM-[A-Z0-9]+$/;

export function createGoogleTagManagerSnippet(containerId: string | undefined): string | null {
  if (!containerId) return null;
  if (!GOOGLE_TAG_MANAGER_ID.test(containerId)) {
    throw new Error("VITE_GTM_ID must be a valid Google Tag Manager container ID.");
  }

  return `<script>(function(w,d,s,l,i){if(w.location.pathname!=='/'||w.location.search||w.location.hash)return;w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!=='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${containerId}');</script>`;
}
