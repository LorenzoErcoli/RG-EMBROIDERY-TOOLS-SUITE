using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
using GMICommons.SharedTypes;

namespace StilistaHostSkeleton
{
    /// <summary>
    /// Quando i punti cuciti escono dal contorno (2026-11-18). Il primo errore vero, una macchia raso a 90° con due fori della
    /// Ricetta, diceva solo «escono di più di 4 mm», e l'oggetto era già tolto: non restava niente da guardare. Adesso
    /// l'errore dice quanti punti escono, di quanto e dove, e il log tiene contorno, fori e punti cuciti in µm, così una
    /// macchia che fallisce si può rifare e disegnare.
    /// </summary>
    public sealed partial class CodexTab
    {
        /// <summary>Quanti punti cuciti escono dal riquadro del contorno più di margine (µm), il più lontano, e i riquadri. Null se non escono.</summary>
        private static string DescriviPuntiFuori(object designObject, int margine)
        {
            var contorno = PuntiConTag(GetReadableMemberValue(designObject, "SourcePath"));
            var cuciti = FindMethodInHierarchy(designObject.GetType(), "Stitches", Type.EmptyTypes)?.Invoke(designObject, null) as TAGGEDPOINT[];
            if (contorno.Count == 0 || cuciti == null || cuciti.Length == 0)
            {
                return "contorno o punti cuciti non leggibili";
            }
            int x0 = contorno.Min(p => p[0]), x1 = contorno.Max(p => p[0]), y0 = contorno.Min(p => p[1]), y1 = contorno.Max(p => p[1]);
            var fuori = 0;
            var peggiore = -1;
            double distanzaPeggiore = 0;
            for (var k = 0; k < cuciti.Length; k++)
            {
                var dx = Math.Max(0, Math.Max(x0 - cuciti[k].X, cuciti[k].X - x1));
                var dy = Math.Max(0, Math.Max(y0 - cuciti[k].Y, cuciti[k].Y - y1));
                var d = Math.Sqrt((double)dx * dx + (double)dy * dy);
                if (d > margine)
                {
                    fuori++;
                    if (d > distanzaPeggiore)
                    {
                        distanzaPeggiore = d;
                        peggiore = k;
                    }
                }
            }
            if (fuori == 0)
            {
                return null;
            }
            Func<double, string> mm = v => (v / 1000.0).ToString("0.##", CultureInfo.InvariantCulture);
            int sx0 = cuciti.Min(p => p.X), sx1 = cuciti.Max(p => p.X), sy0 = cuciti.Min(p => p.Y), sy1 = cuciti.Max(p => p.Y);
            return fuori + " punti cuciti su " + cuciti.Length + " escono di più di " + mm(margine) + " mm; il più lontano, il " +
                   (peggiore + 1) + "°, è a " + mm(distanzaPeggiore) + " mm, in (" + mm(cuciti[peggiore].X) + ", " + mm(cuciti[peggiore].Y) +
                   ") mm, tag " + cuciti[peggiore].Tag + ". Contorno da (" + mm(x0) + ", " + mm(y0) + ") a (" + mm(x1) + ", " + mm(y1) +
                   ") mm, punti cuciti da (" + mm(sx0) + ", " + mm(sy0) + ") a (" + mm(sx1) + ", " + mm(sy1) + ") mm";
        }

        /// <summary>Contorno, aree vuote e punti cuciti in µm, in una riga di log a testa: per rifare e disegnare un oggetto che fallisce.</summary>
        private static void ScriviNelLogLaForma(object designObject, string logPrefix)
        {
            try
            {
                Func<IEnumerable<int[]>, string> riga = punti =>
                    string.Join(" ", punti.Select(p => p[0] + "," + p[1] + (p.Length > 2 && p[2] != 0 ? "," + p[2] : "")));
                ProbeLog.Write(logPrefix + ".Contorno: " + riga(PuntiConTag(GetReadableMemberValue(designObject, "SourcePath"))));
                var k = 0;
                if (GetReadableMemberValue(designObject, "EmptyAreaPaths") is IEnumerable vuote)
                {
                    foreach (var percorso in vuote)
                    {
                        ProbeLog.Write(logPrefix + ".Vuota[" + k++ + "]: " + riga(PuntiDiUnPercorso(percorso)));
                    }
                }
                var orientamento = FindMethodInHierarchy(GetReadableMemberValue(designObject, "OrientationLines")?.GetType(), "GetSimplePoints", Type.EmptyTypes)
                    ?.Invoke(GetReadableMemberValue(designObject, "OrientationLines"), null) as System.Drawing.Point[];
                if (orientamento != null)
                {
                    ProbeLog.Write(logPrefix + ".Orientamento: " + riga(orientamento.Select(p => new[] { p.X, p.Y })));
                }
                var cuciti = FindMethodInHierarchy(designObject.GetType(), "Stitches", Type.EmptyTypes)?.Invoke(designObject, null) as TAGGEDPOINT[];
                if (cuciti != null)
                {
                    ProbeLog.Write(logPrefix + ".Cuciti: " + riga(cuciti.Select(p => new[] { p.X, p.Y, p.Tag })));
                }
            }
            catch (Exception ex)
            {
                ProbeLog.Write(logPrefix + ".Forma: " + DescribeException(ex));
            }
        }
    }
}
