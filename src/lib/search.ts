export function pageGraph(url: string, title: string, description: string, published?: Date, articleAuthor?: string) {
  const { origin, pathname } = new URL(url);
  const person = {
    '@type': 'Person', '@id': origin + '/#arjun', name: 'Arjun M S',
    url: origin + '/about/', jobTitle: 'Backend and AI Engineer',
    sameAs: ['https://github.com/arjun-ms', 'https://www.linkedin.com/in/the-arjun-ms/', 'https://x.com/Arjun_M_S_'],
  };
  const author = { '@id': person['@id'] };
  const website = {
    '@type': 'WebSite', '@id': origin + '/#website', url: origin + '/',
    name: 'Arjun M S', publisher: author,
  };
  const page = {
    '@type': pathname === '/about/' ? 'ProfilePage' : 'WebPage',
    '@id': url + '#page', url, name: title, description,
    isPartOf: { '@id': website['@id'] },
    ...(pathname === '/about/' && { mainEntity: author }),
    ...(pathname === '/refer/' && { about: [
      { '@type': 'Service', name: 'Web application development', provider: author },
      { '@type': 'Service', name: 'AI automation', provider: author },
    ] }),
    ...(published && { mainEntity: {
      '@type': 'BlogPosting', '@id': url + '#article', headline: title.replace(/ - Arjun M S$/, ''),
      datePublished: published.toISOString().slice(0, 10),
      author: !articleAuthor || articleAuthor === person.name ? author : { '@type': 'Person', name: articleAuthor },
      publisher: author, mainEntityOfPage: { '@id': url + '#page' }, url, description,
    }}),
  };
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [person, website, page] })
    .replaceAll('<', '\\u003c');
}
