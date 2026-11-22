// Hash-Router: #/rezepte, #/rezept/<id>, #/swipe, #/zuhause, #/woche, #/einkauf, #/meine, #/neu, #/bearbeiten/<id>

export interface Ansicht {
  el: HTMLElement;
  titel: string;
  anzeigen(params: URLSearchParams): void;
  verlassen?(): void;
}

export function routeLesen(): { name: string; arg: string; params: URLSearchParams } {
  const roh = location.hash.replace(/^#\/?/, '');
  const [pfad, query] = roh.split('?');
  const [name, ...rest] = (pfad || 'rezepte').split('/');
  return { name, arg: decodeURIComponent(rest.join('/')), params: new URLSearchParams(query ?? '') };
}
