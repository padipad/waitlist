// Server component. Runs before first paint so there's no flash of the landing page and no
// intro for return visits (same tab session), reduced-motion visitors, or deep links (#faq).
// Failsafe: if the intro code never starts within 8s, the overlay is removed so nobody is stuck.
export function IntroScript() {
  const js = `(function(){var d=document.documentElement;try{
var skip=sessionStorage.getItem('pp_intro')||location.hash||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if(skip){d.classList.add('pp-intro-done')}else{d.classList.add('pp-intro-active');
setTimeout(function(){if(!window.__ppIntro){d.classList.remove('pp-intro-active');d.classList.add('pp-intro-done')}},8000)}
}catch(e){d.classList.add('pp-intro-done')}})();`;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: js }} />
      <noscript><style>{`#pp-intro{display:none!important}`}</style></noscript>
    </>
  );
}
