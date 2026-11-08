// Puente hacia React. React y ReactDOM se cargan como UMD desde el CDN en
// index.html (sin build). Todos los componentes importan desde aquí para no
// depender del global `window.React` directamente.
const React = window.React;
const ReactDOM = window.ReactDOM;
if (!React || !ReactDOM) {
  throw new Error("React no cargó. Revisá la conexión o los <script> del CDN en index.html.");
}

export { React, ReactDOM };
export const h = React.createElement;
export const { useState, useEffect, useCallback, useContext, createContext, useMemo, Fragment } = React;
