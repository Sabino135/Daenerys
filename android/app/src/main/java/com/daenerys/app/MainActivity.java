package com.daenerys.app;

import android.os.Bundle;
import android.view.Gravity;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.ImageButton;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // La app carga el sitio en vivo (server.url en capacitor.config.json).
        // Limpiamos la caché del WebView en cada arranque para que cualquier
        // cambio publicado en la web se refleje de inmediato, sin reinstalar.
        getBridge().getWebView().clearCache(true);
        addRefreshButton();
    }

    // Botón flotante para recargar la pantalla si se satura o se congela,
    // sin necesidad de cerrar y volver a abrir la app.
    private void addRefreshButton() {
        final WebView webView = getBridge().getWebView();

        ImageButton button = new ImageButton(this);
        button.setImageResource(R.drawable.ic_refresh);
        button.setBackgroundColor(0x00000000);
        android.graphics.drawable.GradientDrawable bg = new android.graphics.drawable.GradientDrawable();
        bg.setShape(android.graphics.drawable.GradientDrawable.OVAL);
        bg.setColor(0xB3080A10);
        bg.setStroke(dp(1), 0x55D4A64A);
        button.setBackground(bg);
        int pad = dp(12);
        button.setPadding(pad, pad, pad, pad);
        button.setElevation(dp(6));
        button.setContentDescription("Actualizar pantalla");
        button.setOnClickListener(v -> {
            button.setEnabled(false);
            webView.reload();
            button.postDelayed(() -> button.setEnabled(true), 1000);
        });

        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(dp(48), dp(48));
        lp.gravity = Gravity.BOTTOM | Gravity.END;
        lp.setMargins(0, 0, dp(16), dp(88));

        FrameLayout content = findViewById(android.R.id.content);
        content.addView(button, lp);
    }

    private int dp(int value) {
        return (int) (value * getResources().getDisplayMetrics().density);
    }
}
