const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("App element not found");
}

app.innerHTML = `
  <main>
    <h1>Reality Simulation</h1>
    <p>The world is waiting to be simulated.</p>
  </main>
`;
