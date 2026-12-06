import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const Auth = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) navigate("/admin", { replace: true });
  }, [user, loading, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Admin toegang</CardTitle>
          <CardDescription>
            Je logt in met je e-mailadres: je krijgt een eenmalige code toegestuurd.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Gewone link (geen client-side navigatie), zodat Cloudflare Access het verzoek onderschept. */}
          <Button asChild className="w-full">
            <a href="/admin">Inloggen</a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
