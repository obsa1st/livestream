<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Fixture;
use App\Services\MatchReportService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function __construct(private readonly MatchReportService $reportService)
    {
    }

    public function show(Request $request, Fixture $fixture): JsonResponse
    {
        $report = $this->reportService->buildStats($fixture);
        // Referee/officials are private: only referees may see them.
        if ($request->user('sanctum')?->role !== 'referee') {
            $report['fixture']->unsetRelation('officials');
        }

        return response()->json($report);
    }

    public function exportPdf(Fixture $fixture)
    {
        $report = $this->reportService->buildStats($fixture);
        $pdf = Pdf::loadView('reports.match_report', $report);

        $filename = sprintf(
            'match-report-%s-vs-%s.pdf',
            $fixture->homeTeam->short_code,
            $fixture->awayTeam->short_code
        );

        return $pdf->download($filename);
    }

    /**
     * Exports Excel-compatible CSV with UTF-8 BOM for direct opening in Microsoft Excel.
     */
    public function exportExcel(Fixture $fixture): StreamedResponse
    {
        $report = $this->reportService->buildStats($fixture);
        $f = $report['fixture'];
        $stats = $report['statistics'];

        $filename = sprintf(
            'match-report-%s-vs-%s.csv',
            $f->homeTeam->short_code,
            $f->awayTeam->short_code
        );

        return response()->streamDownload(function () use ($f, $stats) {
            $out = fopen('php://output', 'w');
            // UTF-8 BOM so Excel opens encoding cleanly
            fwrite($out, "\xEF\xBB\xBF");

            fputcsv($out, ['Football Match Report']);
            fputcsv($out, ['Competition', $f->competition?->name, 'Season', $f->competition?->season]);
            fputcsv($out, ['Fixture', "{$f->homeTeam->name} vs {$f->awayTeam->name}", 'Score', "{$f->home_score} - {$f->away_score}"]);
            fputcsv($out, ['Venue', $f->venue, 'Status', $f->status]);
            fputcsv($out, []);

            fputcsv($out, ['Team Statistics', $f->homeTeam->name, $f->awayTeam->name]);
            foreach ($stats['home'] as $metric => $val) {
                fputcsv($out, [ucwords(str_replace('_', ' ', $metric)), $val, $stats['away'][$metric]]);
            }
            fputcsv($out, []);

            fputcsv($out, ['Match Timeline']);
            fputcsv($out, ['Minute', 'Period', 'Event', 'Team', 'Player', 'Assist / Sub Out', 'Notes']);
            foreach ($f->events as $ev) {
                $min = $ev->extra_minute > 0 ? "{$ev->minute}+{$ev->extra_minute}'" : "{$ev->minute}'";
                fputcsv($out, [
                    $min,
                    $ev->period,
                    $ev->event_type,
                    $ev->team?->name ?? 'Match Official',
                    $ev->player?->full_name ?? '-',
                    $ev->assistPlayer?->full_name ?? '-',
                    $ev->notes ?? '',
                ]);
            }

            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
