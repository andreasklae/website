/** What the browser says when it will not or cannot tell where somebody is. */
export const sorry = (error) => (error?.code === 1 ? 'The browser was told no. You can change that in its settings for this site.'
  : 'I could not find your position just now. Search for the place instead.')

export const LocateNote = () => (
  <p className="vs-note">Your position is rounded to about a kilometre and sent to MET Norway for the weather and to BigDataCloud for its name. It is kept in this browser only, not by this website.</p>
)
