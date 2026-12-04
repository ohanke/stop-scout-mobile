import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { container } from '../../src/di/container';
import { Stop } from '../../src/domain/entities/Stop';
import { Coordinates } from '../../src/domain/value-objects/Coordinates';
import { GeoBoundingBox } from '../../src/domain/value-objects/GeoBoundingBox';
import { useStore } from '../../src/store/useStore';

interface WebViewRegionPayload {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
  zoomLevel: number;
}

interface WebViewStopPayload {
  stopId: number;
  name: string;
  lat: number;
  lon: number;
}

const LEAFLET_MAP_HTML = `
  <!DOCTYPE html>
  <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
      <style>
        body, html, #map { margin: 0; padding: 0; height: 100%; width: 100%; }
        .popup-btn {
          display: block;
          width: 100%;
          margin-top: 6px;
          padding: 6px 10px;
          border: none;
          border-radius: 6px;
          font-weight: 600;
          cursor: pointer;
        }
        .popup-fav { background: #FEF3C7; color: #92400E; }
        .popup-dep { background: #DBEAFE; color: #1E40AF; }
      </style>
    </head>
    <body>
      <div id="map"></div>
      <script>
        var map = L.map('map').setView([54.352, 18.646], 14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '© OpenStreetMap'
        }).addTo(map);

        var stopsLayer = L.layerGroup().addTo(map);
        var userMarker = null;

        function postBridgeMessage(payload) {
          if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
            window.ReactNativeWebView.postMessage(JSON.stringify(payload));
          }
        }

        function createStopPopupElement(stop) {
          var container = document.createElement('div');

          var title = document.createElement('strong');
          title.textContent = stop.name;
          container.appendChild(title);

          var code = document.createElement('div');
          code.textContent = 'Słupek #' + stop.stopId;
          code.style.fontSize = '12px';
          code.style.color = '#6B7280';
          container.appendChild(code);

          var favButton = document.createElement('button');
          favButton.className = 'popup-btn popup-fav';
          favButton.textContent = '⭐ Dodaj do ulubionych';
          favButton.onclick = function() {
            postBridgeMessage({ type: 'ADD_FAVORITE', stop: stop });
          };
          container.appendChild(favButton);

          var departuresButton = document.createElement('button');
          departuresButton.className = 'popup-btn popup-dep';
          departuresButton.textContent = '🚌 Zobacz odjazdy';
          departuresButton.onclick = function() {
            postBridgeMessage({ type: 'SELECT_STOP', stop: stop });
          };
          container.appendChild(departuresButton);

          return container;
        }

        var defaultHubStop = {
          stopId: 2072,
          name: 'Dworzec Główny',
          lat: 54.352,
          lon: 18.646
        };

        function addDefaultHubMarker(openPopup) {
          var marker = L.marker([defaultHubStop.lat, defaultHubStop.lon]).addTo(stopsLayer);
          marker.bindPopup(createStopPopupElement(defaultHubStop));
          if (openPopup) {
            marker.openPopup();
          }
        }

        window.renderStopMarkers = function(stops, shouldShowClusterStops) {
          stopsLayer.clearLayers();
          if (!shouldShowClusterStops || !Array.isArray(stops) || stops.length === 0) {
            addDefaultHubMarker(!shouldShowClusterStops);
            return;
          }

          stops.forEach(function(stop) {
            var marker = L.marker([stop.lat, stop.lon]).addTo(stopsLayer);
            marker.bindPopup(createStopPopupElement(stop));
          });
        };

        window.showUserLocation = function(lat, lon) {
          if (userMarker) {
            map.removeLayer(userMarker);
          }
          userMarker = L.circleMarker([lat, lon], {
            radius: 9,
            fillColor: '#2563EB',
            color: '#FFFFFF',
            weight: 2,
            opacity: 1,
            fillOpacity: 0.9
          }).addTo(map);
          userMarker.bindPopup('<b>Twoja lokalizacja</b>').openPopup();
          map.setView([lat, lon], 16);
        };

        function notifyRegionChange() {
          var bounds = map.getBounds();
          postBridgeMessage({
            type: 'REGION_CHANGE',
            bounds: {
              minLat: bounds.getSouth(),
              maxLat: bounds.getNorth(),
              minLon: bounds.getWest(),
              maxLon: bounds.getEast(),
              zoomLevel: map.getZoom()
            }
          });
        }

        addDefaultHubMarker(true);
        map.on('moveend', notifyRegionChange);
        map.on('zoomend', notifyRegionChange);
        setTimeout(notifyRegionChange, 400);
      </script>
    </body>
  </html>
`;

export default function MapTabScreen() {
  const router = useRouter();
  const webViewRef = useRef<WebView<object>>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [zoomStatusText, setZoomStatusText] = useState(
    'Przybliż mapę (zoom 14/15), aby załadować przystanki z SQLite'
  );

  useEffect(() => {
    container.syncStopsUseCase.execute(false).catch((error) => {
      console.warn('Synchronizacja przystanków na mapie nie powiodła się:', error);
    });
  }, []);

  const handleRegionChange = useCallback(async (bounds: WebViewRegionPayload) => {
    try {
      const boundingBox = new GeoBoundingBox(
        bounds.minLat,
        bounds.maxLat,
        bounds.minLon,
        bounds.maxLon,
        bounds.zoomLevel
      );

      const roundedZoom = Math.floor(bounds.zoomLevel);

      if (!boundingBox.shouldRenderMarkers()) {
        setZoomStatusText(
          `Zoom ${roundedZoom}/${GeoBoundingBox.MIN_ZOOM_FOR_MARKERS} • Przybliż, aby zobaczyć przystanki`
        );
        webViewRef.current?.injectJavaScript(
          'window.renderStopMarkers([], false); true;'
        );
        return;
      }

      const stopsInBox = await container.stopsInBoundingBoxUseCase.execute(boundingBox);
      const markerPayload: WebViewStopPayload[] = stopsInBox.map((stop) => ({
        stopId: stop.stopId,
        name: stop.stopName,
        lat: stop.coordinates.latitude,
        lon: stop.coordinates.longitude,
      }));

      setZoomStatusText(
        `Zoom ${roundedZoom} • Przystanki w widoku (SQLite): ${markerPayload.length}`
      );

      const serializedPayload = JSON.stringify(markerPayload);
      webViewRef.current?.injectJavaScript(
        `window.renderStopMarkers(${serializedPayload}, true); true;`
      );
    } catch (error) {
      console.error('Błąd zapytania GeoBoundingBox w SQLite:', error);
    }
  }, []);

  const handleCenterOnUser = async () => {
    try {
      setIsLoadingLocation(true);
      const coordinates = await container.locationService.getCurrentPosition();

      if (!coordinates) {
        Alert.alert(
          'Wymagane uprawnienia',
          'Aplikacja potrzebuje dostępu do lokalizacji, aby wskazać Twoją pozycję na mapie.'
        );
        return;
      }

      webViewRef.current?.injectJavaScript(
        `window.showUserLocation(${coordinates.latitude}, ${coordinates.longitude}); true;`
      );
    } catch (error) {
      Alert.alert('Błąd GPS', 'Nie udało się pobrać aktualnej pozycji urządzenia.');
      console.error(error);
    } finally {
      setIsLoadingLocation(false);
    }
  };

  const handleWebViewMessage = async (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);

      if (data.type === 'REGION_CHANGE' && data.bounds) {
        await handleRegionChange(data.bounds);
        return;
      }

      if (data.type === 'ADD_FAVORITE' && data.stop) {
        const rawStop: WebViewStopPayload = data.stop;
        const stopEntity = new Stop(
          Number(rawStop.stopId),
          rawStop.name,
          new Coordinates(Number(rawStop.lat), Number(rawStop.lon))
        );
        await useStore
          .getState()
          .addFavoriteOptimistic(stopEntity, container.stopRepository);
        Alert.alert(
          'Dodano',
          `Przystanek ${stopEntity.stopName} został dodany do ulubionych.`
        );
        return;
      }

      if (data.type === 'SELECT_STOP' && data.stop) {
        const rawStop: WebViewStopPayload = data.stop;
        const stopEntity = new Stop(
          Number(rawStop.stopId),
          rawStop.name,
          new Coordinates(Number(rawStop.lat), Number(rawStop.lon))
        );
        useStore.getState().setSelectedStop(stopEntity);
        router.navigate('/');
      }
    } catch (error) {
      console.error('Błąd parsowania wiadomości z WebView:', error);
    }
  };

  if (Platform.OS === 'web') {
    return (
      <View style={styles.webFallbackContainer}>
        <Text style={styles.webFallbackTitle}>Mapa Leaflet (WebView)</Text>
        <Text style={styles.webFallbackSubtitle}>
          Interaktywna mapa WebView i natywny moduł GPS wymagają urządzenia mobilnego
          (Android / iOS).
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WebView<object>
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: LEAFLET_MAP_HTML }}
        style={styles.map}
        onMessage={handleWebViewMessage}
      />

      <View style={styles.statusBanner}>
        <Text style={styles.statusBannerText}>{zoomStatusText}</Text>
      </View>

      <TouchableOpacity
        disabled={isLoadingLocation}
        onPress={handleCenterOnUser}
        style={styles.fabButton}
      >
        {isLoadingLocation ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={styles.fabText}>📍 Zlokalizuj mnie</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: '100%',
    height: '100%',
  },
  statusBanner: {
    position: 'absolute',
    top: 12,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  statusBannerText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  fabButton: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 24,
    elevation: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  webFallbackContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F3F4F6',
  },
  webFallbackTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  webFallbackSubtitle: {
    fontSize: 14,
    color: '#4B5563',
    textAlign: 'center',
  },
});
