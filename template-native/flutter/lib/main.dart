import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:local_auth/local_auth.dart';
import 'package:webview_flutter/webview_flutter.dart';

void main() => runApp(const KgGeneratedApp());

class KgGeneratedApp extends StatelessWidget {
  const KgGeneratedApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: __APP_NAME_DART__,
      theme: ThemeData(colorSchemeSeed: const Color(0xff0f766e)),
      home: const KgHomePage(),
    );
  }
}

class KgHomePage extends StatefulWidget {
  const KgHomePage({super.key});

  @override
  State<KgHomePage> createState() => _KgHomePageState();
}

class _KgHomePageState extends State<KgHomePage> {
  final LocalAuthentication _auth = LocalAuthentication();
  WebViewController? _webViewController;
  HttpServer? _assetServer;
  String _status = 'Démarrage de l’application…';

  @override
  void initState() {
    super.initState();
    unawaited(_startApp());
  }

  Future<void> _startApp() async {
    try {
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      _assetServer = server;
      server.listen((request) {
        unawaited(_serveAsset(request));
      });

      final controller = WebViewController();
      await controller.setJavaScriptMode(JavaScriptMode.unrestricted);
      await controller.addJavaScriptChannel(
        'KgBiometricBridge',
        onMessageReceived: (message) {
          unawaited(_handleBiometricRequest(message.message));
        },
      );
      await controller.setNavigationDelegate(
        NavigationDelegate(
          onNavigationRequest: (request) {
            final uri = Uri.tryParse(request.url);
            return uri != null &&
                    uri.host == 'localhost' &&
                    uri.port == server.port
                ? NavigationDecision.navigate
                : NavigationDecision.prevent;
          },
        ),
      );
      _webViewController = controller;
      if (mounted) setState(() => _status = 'Application prête');
      await controller.loadRequest(
        Uri(
          scheme: 'http',
          host: 'localhost',
          port: server.port,
          path: '/apps/__APP_SLUG__/index.html',
        ),
      );
    } on Exception catch (error) {
      if (mounted) setState(() => _status = 'Démarrage impossible : $error');
    }
  }

  Future<void> _serveAsset(HttpRequest request) async {
    final requestPath = request.uri.path;
    final segments = request.uri.pathSegments;
    if (segments.any((segment) => segment == '.' || segment == '..') ||
        (!requestPath.startsWith('/apps/') &&
            !requestPath.startsWith('/core/'))) {
      request.response.statusCode = HttpStatus.notFound;
      await request.response.close();
      return;
    }

    final assetPath = 'assets/www$requestPath';
    try {
      final data = await rootBundle.load(assetPath);
      final bytes = data.buffer.asUint8List(data.offsetInBytes, data.lengthInBytes);
      request.response.headers
        ..contentType = _contentType(requestPath)
        ..set(HttpHeaders.xContentTypeOptionsHeader, 'nosniff')
        ..set(HttpHeaders.cacheControlHeader, 'no-store');
      request.response.add(bytes);
    } on FlutterError catch (error) {
      debugPrint('Asset Android introuvable ($assetPath) : $error');
      request.response.statusCode = HttpStatus.notFound;
    }
    await request.response.close();
  }

  ContentType _contentType(String requestPath) {
    final extension = requestPath.split('.').last.toLowerCase();
    return switch (extension) {
      'html' => ContentType('text', 'html', charset: 'utf-8'),
      'js' || 'mjs' => ContentType('application', 'javascript', charset: 'utf-8'),
      'json' || 'webmanifest' => ContentType('application', 'json', charset: 'utf-8'),
      'css' => ContentType('text', 'css', charset: 'utf-8'),
      'svg' => ContentType('image', 'svg+xml'),
      'png' => ContentType('image', 'png'),
      'jpg' || 'jpeg' => ContentType('image', 'jpeg'),
      'webp' => ContentType('image', 'webp'),
      _ => ContentType.binary,
    };
  }

  Future<bool> _authenticate({
    required String reason,
    bool updateStatus = true,
  }) async {
    try {
      final supported = await _auth.isDeviceSupported();
      if (!supported) {
        if (updateStatus && mounted) {
          setState(() => _status = 'Biométrie ou verrouillage système indisponible.');
        }
        return false;
      }

      final authenticated = await _auth.authenticate(
        localizedReason: reason,
        options: const AuthenticationOptions(
          biometricOnly: false,
          stickyAuth: true,
        ),
      );
      if (updateStatus && mounted) {
        setState(() {
          _status = authenticated
              ? 'Identité confirmée par Android.'
              : 'Authentification annulée ou refusée.';
        });
      }
      return authenticated;
    } on Exception catch (error) {
      if (updateStatus && mounted) {
        setState(() => _status = 'Authentification impossible : $error');
      }
      return false;
    }
  }

  Future<void> _handleBiometricRequest(String rawMessage) async {
    final request = jsonDecode(rawMessage) as Map<String, dynamic>;
    final requestId = request['id'] as String?;
    if (requestId == null) return;

    final reason = request['reason'] as String? ?? 'Confirmer votre identité';
    final authenticated = await _authenticate(reason: reason, updateStatus: false);
    final detail = jsonEncode({
      'id': requestId,
      'success': authenticated,
      'message': authenticated
          ? 'Identité confirmée par Android.'
          : 'Authentification annulée ou refusée.',
    });
    await _webViewController?.runJavaScript(
      "window.dispatchEvent(new CustomEvent('kg-biometric-result',{detail:$detail}));",
    );
  }

  @override
  void dispose() {
    final server = _assetServer;
    if (server != null) unawaited(server.close(force: true).then((_) {}));
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(__APP_NAME_DART__),
        actions: [
          IconButton(
            tooltip: 'Authentification biométrique',
            onPressed: () async {
              await _authenticate(
                reason: 'Confirmer votre identité pour ' + __APP_NAME_DART__,
              );
            },
            icon: const Icon(Icons.fingerprint),
          ),
        ],
      ),
      body: Column(
        children: [
          Material(
            color: Theme.of(context).colorScheme.surfaceContainerHighest,
            child: Padding(
              padding: const EdgeInsets.all(8),
              child: Row(
                children: [
                  const Icon(Icons.security),
                  const SizedBox(width: 8),
                  Expanded(child: Text(_status)),
                  TextButton(
                    onPressed: () async {
                      await _authenticate(
                        reason: 'Confirmer votre identité pour ' + __APP_NAME_DART__,
                      );
                    },
                    child: const Text('Vérifier'),
                  ),
                ],
              ),
            ),
          ),
          Expanded(
            child: _webViewController == null
                ? const Center(child: CircularProgressIndicator())
                : WebViewWidget(controller: _webViewController!),
          ),
        ],
      ),
    );
  }
}
