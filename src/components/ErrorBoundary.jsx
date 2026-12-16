import { Component } from "react";
import { AlertTriangle } from "lucide-react";
import { traducir } from "../lib/i18n.jsx";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("[NutriAI] Error no controlado:", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="nai-error-app" role="alert">
          <AlertTriangle className="nai-error-icono" aria-hidden="true" />
          <h1>{traducir("error.titulo")}</h1>
          <p>{traducir("error.cuerpo")}</p>
          <button type="button" onClick={() => window.location.reload()}>{traducir("error.reiniciar")}</button>
        </div>
      );
    }
    return this.props.children;
  }
}
