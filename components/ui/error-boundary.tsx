"use client"

import React, { Component, ErrorInfo, ReactNode } from "react";
import { Button } from "./button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./card";
import { AlertCircle } from "lucide-react";

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      let errorMessage = this.state.error?.message || "An unexpected error occurred.";
      let isFirestoreError = false;

      try {
        const parsed = JSON.parse(errorMessage);
        if (parsed.operationType && parsed.error) {
          isFirestoreError = true;
          errorMessage = `Database Error: ${parsed.error} during ${parsed.operationType} on path ${parsed.path}`;
        }
      } catch (e) {
        // Not a JSON error
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-cinema-black p-4">
          <Card className="w-full max-w-md border-error-red/50">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-error-red/10 flex items-center justify-center text-error-red">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <div>
                  <CardTitle className="text-error-red">Something went wrong</CardTitle>
                  <CardDescription>We encountered an error while processing your request.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-md bg-deep-surface p-4 border border-border-dark overflow-auto">
                <p className="text-sm font-mono text-text-secondary whitespace-pre-wrap break-words">
                  {errorMessage}
                </p>
              </div>
              <Button 
                variant="default" 
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  window.location.reload();
                }}
              >
                Reload Application
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
