const tracks = (ids) => ids.map((id) => `spotify:track:${id}`);

const APOLLO = tracks(["2iOzx4XrUNl9UiS0SdghEQ", "4S9j7mGGvqmHEJR3Xd9sU4", "2uIb2kCEuYjSy9sC4snvJs", "080LoPrJwr8hTVgtd63ArO", "4ZknuVR2jOpMOcfwWpsuEr",
  "15WqOeDS6w68mMEh4T1jvq", "54pOYMGHYykeGRuJMVaQOq", "4usFUwy5LtJvUS55zKkM9E", "30BavOyMpZnvVlAtxuWZIX", "4S2oyp0ukLTVIuuOJXqyva", "2Z81Ao2PO7UANNZBplQ29O",
  "0xgG520PaZcbfcaPukgtB6", "64Dnv4B4QHCnZXobA30iHJ", "7lSDwJf1bH1AYxUJTxH8eG", "7BMC0oIPMdURZ2GIhGTt0a", "4phZPrD6ypIxjnHJJFnnKs", "3W84bJQ1zzpTML5ux6ss9s",
  "1i9y4UqEZXYjkcRtOvKb3W", "3xnTaIguNF0l6vGIODnits", "0S4SayETIzijgYF0MUSiY7", "0ZDcoExPAec1FtG6Jsu593", "3fstJkqRRAGRga8qDkuPEc", "5Qpkug9gDa6yQAMzpIgaDL"]);
const STARS_OF_THE_LID = tracks(["4TrCvd1PrqI14lZb7tEtYo", "477naywDON3t1iAF4COlOV", "2Uy2p6tkVLj6vaVznKpNCs", "3OgkfYg13Jj96E982moWje", "0QWg9GVhRxE2r72Tw7PIzF",
  "7m2iqOIBuCT0XvMkv4wYNv", "2U9rXVRiRnRTL1Y3H1sReI", "4hx8EYJ54QzRf7KrVrNn1H", "19i0eqVS2lrRToPje5e6Rg", "3sLgMuBTIEp761Zi7bl5im"]);

export const isHouseTrack = (uri) => APOLLO.includes(uri) || STARS_OF_THE_LID.includes(uri);

export const pickTrack = (current) => {
  const list = Math.random() < 0.5 ? APOLLO : STARS_OF_THE_LID;
  const options = list.filter((u) => u !== current);
  const uri = options[Math.floor(Math.random() * options.length)];
  window.__musicSource = list === APOLLO ? "apollo" : "sotl";
  return uri;
};
