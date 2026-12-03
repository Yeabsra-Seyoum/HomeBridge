type Router = { push: (href: string) => void };
type Navigate = (params: { decorateUrl: (url: string) => string }) => void;

// After Clerk activates the new session, go to `path`. decorateUrl may turn it
// into an absolute URL (Safari cookie refresh), which needs a full page load.
export function navigateTo(router: Router, path: string): Navigate {
  return ({ decorateUrl }) => {
    const url = decorateUrl(path);
    if (url.startsWith('http')) window.location.href = url;
    else router.push(url);
  };
}
