"""Sun elevation angle (degrees) from the NOAA solar position equations.

Used at inference time to reproduce PVGIS's `H_sun` feature, which PVGIS reports
at the middle of each hour (hh:30 UTC).
"""
import numpy as np
import pandas as pd


def sun_elevation(times_utc: pd.DatetimeIndex, lat: float, lon: float) -> np.ndarray:
    t = pd.DatetimeIndex(times_utc)
    jd = t.to_julian_date().to_numpy()
    jc = (jd - 2451545.0) / 36525.0

    l0 = np.mod(280.46646 + jc * (36000.76983 + jc * 0.0003032), 360)
    m = 357.52911 + jc * (35999.05029 - 0.0001537 * jc)
    e = 0.016708634 - jc * (0.000042037 + 0.0000001267 * jc)
    mr = np.radians(m)
    c = (np.sin(mr) * (1.914602 - jc * (0.004817 + 0.000014 * jc))
         + np.sin(2 * mr) * (0.019993 - 0.000101 * jc) + np.sin(3 * mr) * 0.000289)
    app_long = l0 + c - 0.00569 - 0.00478 * np.sin(np.radians(125.04 - 1934.136 * jc))
    obliq = (23 + (26 + (21.448 - jc * (46.815 + jc * (0.00059 - jc * 0.001813))) / 60) / 60
             + 0.00256 * np.cos(np.radians(125.04 - 1934.136 * jc)))
    decl = np.arcsin(np.sin(np.radians(obliq)) * np.sin(np.radians(app_long)))

    y = np.tan(np.radians(obliq / 2)) ** 2
    l0r = np.radians(l0)
    eot = 4 * np.degrees(y * np.sin(2 * l0r) - 2 * e * np.sin(mr) + 4 * e * y * np.sin(mr) * np.cos(2 * l0r)
                         - 0.5 * y * y * np.sin(4 * l0r) - 1.25 * e * e * np.sin(2 * mr))

    minutes = (t.hour * 60 + t.minute + t.second / 60).to_numpy()
    true_solar = np.mod(minutes + eot + 4 * lon, 1440)
    hour_angle = np.radians(np.where(true_solar / 4 < 0, true_solar / 4 + 180, true_solar / 4 - 180))
    latr = np.radians(lat)
    cos_zen = np.sin(latr) * np.sin(decl) + np.cos(latr) * np.cos(decl) * np.cos(hour_angle)
    return 90 - np.degrees(np.arccos(np.clip(cos_zen, -1, 1)))


def pvgis_h_sun(hour_starts_utc: pd.DatetimeIndex, lat: float, lon: float) -> np.ndarray:
    """H_sun as PVGIS reports it for the hour starting at each timestamp (evaluated at hh:30)."""
    # PVGIS reports 0 once the sun is below the horizon
    h = sun_elevation(pd.DatetimeIndex(hour_starts_utc) + pd.Timedelta(minutes=30), lat, lon)
    return np.clip(h, 0, None)
