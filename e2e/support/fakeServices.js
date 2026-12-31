// StudyDen loads its map and address search from Barikoi. The tests replace
// those with fixed answers, so they need no internet connection or API key and
// always get the same result. StudyDen's own server is never faked.

export const FAKE_PLACE = {
  address: 'House 12, Road 5, Dhanmondi, Dhaka',
  area: 'Dhanmondi',
  latitude: 23.7461,
  longitude: 90.3742,
};

// The smallest map library that the app's code can run against.
const FAKE_MAP_SCRIPT = `
  window.bkoigl = {
    Map: class {
      on(event, callback) { if (event === 'load') setTimeout(callback); }
      addControl() {} addSource() {} addLayer() {} getSource() {}
      flyTo() {} easeTo() {} fitBounds() {} getZoom() { return 14; } remove() {}
    },
    Marker: class {
      setLngLat() { return this; } addTo() { return this; } on() {}
    },
    NavigationControl: class {},
    LngLatBounds: class { extend() {} },
  };
`;

export async function fakeServices(page) {
  await page.route('https://unpkg.com/**', (route) =>
    route.request().url().endsWith('.js')
      ? route.fulfill({ contentType: 'text/javascript', body: FAKE_MAP_SCRIPT })
      : route.fulfill({ contentType: 'text/css', body: '' })
  );
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ contentType: 'text/css', body: '' })
  );
  await page.route('https://barikoi.xyz/**', (route) =>
    route.request().url().includes('/autocomplete/')
      ? route.fulfill({ json: { places: [FAKE_PLACE] } })
      : route.fulfill({ json: { place: FAKE_PLACE } })
  );
}
