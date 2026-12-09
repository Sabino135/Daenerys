package com.daenerys.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // La app carga el sitio en vivo (server.url en capacitor.config.json).
        // Limpiamos la caché del WebView en cada arranque para que cualquier
        // cambio publicado en la web se refleje de inmediato, sin reinstalar.
        getBridge().getWebView().clearCache(true);
    }
}
