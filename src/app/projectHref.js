// On Pages only the fixed routes exist as files. Keep the project ID out of the path.
export function projectHref(id) {
  return import.meta.env.MODE === 'pages'
    ? '/projects/?project=' + encodeURIComponent(id)
    : '/projects/' + id;
}
