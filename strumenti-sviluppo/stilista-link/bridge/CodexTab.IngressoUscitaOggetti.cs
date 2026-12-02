using System;
using System.Collections.Generic;
using System.Drawing;

namespace StilistaHostSkeleton
{
    /// <summary>
    /// Ingresso e uscita dentro POST /oggetti (2026-11-19). Prima la Ricetta li dava con POST /ingresso-uscita dopo
    /// ogni macchia: un ricalcolo in più e 1,5 s di attesa fissa per rileggerli, circa 2 s a macchia. Adesso ogni fill
    /// può avere inizio_mm e fine_mm, nello stesso riferimento di geometry.outer, e si scrivono sull'oggetto prima del
    /// ricalcolo, come fa /ingresso-uscita (InizioFineStato Enabled, setPointFromUI su PuntoInizio e PuntoFine).
    /// Stilista li rispetta solo sul contorno (sapere/codice/stilista-ingresso-uscita.md): un punto lontano dal
    /// contorno ferma il programma prima di creare.
    /// </summary>
    public sealed partial class CodexTab
    {
        /// <summary>Quanto inizio_mm e fine_mm possono stare lontani dal contorno esterno.</summary>
        private const double IngressoUscitaDalContornoMm = 0.5;

        private static Point? PuntoInMicron(double[] p)
        {
            return p != null && p.Length == 2
                ? new Point(JsonBridge.MillimetersToMicrons(p[0]), JsonBridge.MillimetersToMicrons(p[1]))
                : (Point?)null;
        }

        /// <summary>Cosa non va in inizio_mm e fine_mm prima di creare, o null.</summary>
        private static string ControllaIngressoUscitaChiesti(JsonObjectSpec spec, bool isRunning, List<Point> esterno)
        {
            if (spec.InizioMm == null && spec.FineMm == null)
            {
                return null;
            }
            if (isRunning)
            {
                return "inizio_mm e fine_mm valgono solo per i riempimenti (fill), non per un running";
            }
            foreach (var coppia in new[] { Tuple.Create("inizio_mm", spec.InizioMm), Tuple.Create("fine_mm", spec.FineMm) })
            {
                var p = coppia.Item2;
                if (p == null)
                {
                    continue;
                }
                if (p.Length != 2 || double.IsNaN(p[0]) || double.IsNaN(p[1]) || double.IsInfinity(p[0]) || double.IsInfinity(p[1]))
                {
                    return coppia.Item1 + " vuole due numeri, [x, y] in mm";
                }
                var d = DistanzaDalContorno(new PointF((float)(p[0] * 1000.0), (float)(p[1] * 1000.0)), esterno) / 1000.0;
                if (d > IngressoUscitaDalContornoMm)
                {
                    return coppia.Item1 + " è a " + d.ToString("0.##", System.Globalization.CultureInfo.InvariantCulture) +
                           " mm dal contorno esterno: Stilista lo rispetta solo sul contorno (al massimo " +
                           IngressoUscitaDalContornoMm.ToString(System.Globalization.CultureInfo.InvariantCulture) + " mm)";
                }
            }
            return null;
        }

        private static double DistanzaDalContorno(PointF p, List<Point> anello)
        {
            var minima = double.MaxValue;
            for (var i = 0; i < anello.Count; i++)
            {
                minima = Math.Min(minima, DistanzaDalLato(p, anello[i], anello[(i + 1) % anello.Count]));
            }
            return minima;
        }

        /// <summary>Scrive inizio e fine chiesti sull'oggetto appena nato, prima del ricalcolo. Null se va bene, se no il motivo.</summary>
        private static string ScriviIngressoUscitaChiesti(object designObject, JsonObjectSpec spec, string logPrefix)
        {
            var inizio = PuntoInMicron(spec.InizioMm);
            var fine = PuntoInMicron(spec.FineMm);
            if (!inizio.HasValue && !fine.HasValue)
            {
                return null;
            }
            var esito = ScriviIngressoUscita(designObject, inizio, fine, true);
            ProbeLog.Write(logPrefix + ".IngressoUscita: " + esito);
            if ((inizio.HasValue && !esito.Contains("PuntoInizio scritto")) ||
                (fine.HasValue && !esito.Contains("PuntoFine scritto")))
            {
                return "ingresso e uscita non scritti: " + esito;
            }
            return null;
        }

        /// <summary>Dopo il ricalcolo: inizio e fine chiesti sono ancora scelti sull'oggetto. Null se sì, se no il motivo.</summary>
        private static string VerificaIngressoUscita(object designObject, JsonObjectSpec spec, int indice, string logPrefix)
        {
            var inizio = PuntoInMicron(spec.InizioMm);
            var fine = PuntoInMicron(spec.FineMm);
            if (!inizio.HasValue && !fine.HasValue)
            {
                return null;
            }
            ProbeLog.Write(logPrefix + ".IngressoUscita: " + DescriviIngressoUscita(designObject, indice, inizio, fine));
            var marcatori = GetReadableMemberValue(designObject, "EnterExitMarkers") ?? GetReadableMemberValue(designObject, "myIniEndPoint");
            Func<string, bool> scelto = nome =>
                GetReadableMemberValue(GetReadableMemberValue(marcatori, nome), "Point") is Point q && q.X != NonScelto;
            if (inizio.HasValue && !scelto("PuntoInizio"))
            {
                return "dopo il ricalcolo Stilista non ha più l'inizio chiesto (decide lui da dove partire)";
            }
            if (fine.HasValue && !scelto("PuntoFine"))
            {
                return "dopo il ricalcolo Stilista non ha più la fine chiesta (decide lui dove finire)";
            }
            return null;
        }
    }
}
