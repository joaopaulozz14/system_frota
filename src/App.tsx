import { BrowserRouter } from "react-router-dom";
import Router from "./router";
import { FrotaProvider } from "./data/FrotaProvider";

function App() {
  return (
    <BrowserRouter>
      <FrotaProvider>
        <Router />
      </FrotaProvider>
    </BrowserRouter>
  );
}

export default App;
