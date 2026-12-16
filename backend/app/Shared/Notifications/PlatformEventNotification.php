<?php

declare(strict_types=1);

namespace App\Shared\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Symfony\Component\Mime\Email;

class PlatformEventNotification extends Notification implements ShouldBeEncrypted, ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /**
     * @var list<int>
     */
    public array $backoff = [10, 60];

    /**
     * @param  array<string, string>  $details
     */
    public function __construct(
        public readonly string $subjectLine,
        public readonly string $badge,
        public readonly string $headline,
        public readonly string $intro,
        public readonly string $preheaderText,
        public readonly array $details = [],
        public readonly ?string $ctaLabel = null,
        public readonly ?string $ctaPathOrUrl = null,
        public readonly ?string $calloutTitle = null,
        public readonly ?string $calloutBody = null,
        public readonly string $referenceTag = 'gursha-event'
    ) {
        $this->afterCommit();
    }

    public static function verifyEmail(string $verificationUrl, int $expireMinutes = 60): self
    {
        return new self(
            subjectLine: 'Verify your Gursha recovery email',
            badge: 'Email Verification',
            headline: 'Confirm your email address',
            intro: 'Verify ownership of this email address so you can receive security alerts, campaign updates, and payout confirmations from Gursha.',
            preheaderText: "Verify your Gursha email — link expires in {$expireMinutes} minutes.",
            details: [
                'Validity' => "{$expireMinutes} minutes · One-time link",
            ],
            ctaLabel: 'Verify Email Address',
            ctaPathOrUrl: $verificationUrl,
            calloutTitle: 'Didn’t add this email?',
            calloutBody: 'If you did not request email verification on Gursha, ignore this message and this address will stay unverified.',
            referenceTag: substr(hash('sha256', $verificationUrl), 0, 24)
        );
    }

    public static function campaignActivated(string $campaignTitle, string $budgetEtb, string $rewardEtb): self
    {
        return new self(
            subjectLine: "Campaign live: {$campaignTitle}",
            badge: 'Campaign Active',
            headline: 'Your campaign escrow is active',
            intro: "Funding for \"{$campaignTitle}\" has been verified and your ad quest is now eligible for verified Ethiopian viewers.",
            preheaderText: "{$campaignTitle} is now active with {$budgetEtb} ETB in escrow.",
            details: [
                'Campaign' => $campaignTitle,
                'Funded Escrow' => "{$budgetEtb} ETB",
                'Reward Per View' => "{$rewardEtb} ETB",
            ],
            ctaLabel: 'Open Advertiser Portal',
            ctaPathOrUrl: '/advertiser',
            calloutTitle: 'Real-time attention analytics',
            calloutBody: 'Track completed views, 15-second quiz recall accuracy, and survey responses from your Advertiser Portal.',
            referenceTag: substr(hash('sha256', "activated:{$campaignTitle}:{$budgetEtb}"), 0, 24)
        );
    }

    public static function campaignDepleted(string $campaignTitle, string $totalBudgetEtb): self
    {
        return new self(
            subjectLine: "Campaign escrow depleted: {$campaignTitle}",
            badge: 'Escrow Depleted',
            headline: 'Your campaign budget has been reached',
            intro: "\"{$campaignTitle}\" has distributed its funded escrow to verified viewers and is now paused from the live feed.",
            preheaderText: "{$campaignTitle} has used its {$totalBudgetEtb} ETB budget.",
            details: [
                'Campaign' => $campaignTitle,
                'Total Budget Used' => "{$totalBudgetEtb} ETB",
                'Status' => 'Depleted',
            ],
            ctaLabel: 'Top Up Campaign Escrow',
            ctaPathOrUrl: '/advertiser',
            calloutTitle: 'Ready for another run?',
            calloutBody: 'Top up this campaign’s escrow balance anytime to resume serving verified quests.',
            referenceTag: substr(hash('sha256', "depleted:{$campaignTitle}"), 0, 24)
        );
    }

    public static function payoutCompleted(string $reference, string $amountEtb, string $methodLabel): self
    {
        return new self(
            subjectLine: "Payout sent: {$amountEtb} ETB ({$reference})",
            badge: 'Payout Disbursed',
            headline: 'Your withdrawal is complete',
            intro: "We have disbursed your withdrawal request of {$amountEtb} ETB via {$methodLabel}.",
            preheaderText: "Payout {$reference} for {$amountEtb} ETB has been disbursed.",
            details: [
                'Reference' => $reference,
                'Amount' => "{$amountEtb} ETB",
                'Rail' => $methodLabel,
                'Status' => 'Disbursed',
            ],
            ctaLabel: 'View Wallet Ledger',
            ctaPathOrUrl: '/wallet',
            calloutTitle: 'Receipt verification',
            calloutBody: 'Funds have left escrow to your chosen Ethiopian mobile wallet or bank account.',
            referenceTag: substr(hash('sha256', "payout-ok:{$reference}"), 0, 24)
        );
    }

    public static function payoutRejected(string $reference, string $amountEtb, string $reason): self
    {
        return new self(
            subjectLine: "Payout reversed to wallet: {$reference}",
            badge: 'Payout Reversed',
            headline: 'Your withdrawal was returned to escrow',
            intro: "Withdrawal {$reference} ({$amountEtb} ETB) could not be completed and the full amount has been refunded to your Gursha wallet balance.",
            preheaderText: "Withdrawal {$reference} refunded {$amountEtb} ETB to your wallet.",
            details: [
                'Reference' => $reference,
                'Refunded Amount' => "{$amountEtb} ETB",
                'Reason' => $reason,
            ],
            ctaLabel: 'Check Wallet Balance',
            ctaPathOrUrl: '/wallet',
            calloutTitle: 'Your balance is safe',
            calloutBody: 'Review your payout account details or contact Gursha support if you need help completing cashout.',
            referenceTag: substr(hash('sha256', "payout-reject:{$reference}"), 0, 24)
        );
    }

    public static function campaignClosed(string $campaignTitle, string $refundedEtb, string $reason): self
    {
        return new self(
            subjectLine: "Campaign closed: {$campaignTitle}",
            badge: 'Campaign Closed',
            headline: 'Campaign closed and escrow reconciled',
            intro: "\"{$campaignTitle}\" has been closed and any unspent escrow balance has been reconciled for return.",
            preheaderText: "{$campaignTitle} closed with {$refundedEtb} ETB unspent escrow reconciled.",
            details: [
                'Campaign' => $campaignTitle,
                'Unspent Escrow Refunded' => "{$refundedEtb} ETB",
                'Closure Reason' => $reason,
            ],
            ctaLabel: 'Review Campaigns',
            ctaPathOrUrl: '/advertiser',
            calloutTitle: 'Escrow settlement complete',
            calloutBody: 'Final campaign analytics and session breakdowns remain available in your Advertiser Portal.',
            referenceTag: substr(hash('sha256', "campaign-closed:{$campaignTitle}:{$refundedEtb}"), 0, 24)
        );
    }

    public static function depositRejected(string $campaignTitle, string $reference, string $amountEtb, string $reason): self
    {
        return new self(
            subjectLine: "Deposit not approved: {$reference}",
            badge: 'Deposit Rejected',
            headline: 'Manual bank transfer could not be verified',
            intro: "Your bank transfer proof for \"{$campaignTitle}\" ({$amountEtb} ETB, Ref {$reference}) could not be confirmed by operations.",
            preheaderText: "Bank deposit {$reference} for {$campaignTitle} was rejected.",
            details: [
                'Campaign' => $campaignTitle,
                'Deposit Reference' => $reference,
                'Amount' => "{$amountEtb} ETB",
                'Reason' => $reason,
            ],
            ctaLabel: 'Review Campaign Escrow',
            ctaPathOrUrl: '/advertiser',
            calloutTitle: 'Need assistance?',
            calloutBody: 'Double-check your transfer reference and resubmit payment proof or reach out via Support.',
            referenceTag: substr(hash('sha256', "deposit-rejected:{$reference}"), 0, 24)
        );
    }

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $frontendUrl = rtrim((string) (config('services.chapa.frontend_url') ?: config('app.url')), '/');
        $ctaUrl = null;
        if ($this->ctaPathOrUrl !== null && $this->ctaPathOrUrl !== '') {
            $ctaUrl = str_starts_with($this->ctaPathOrUrl, 'http')
                ? $this->ctaPathOrUrl
                : $frontendUrl . '/' . ltrim($this->ctaPathOrUrl, '/');
        }

        return (new MailMessage)
            ->subject($this->subjectLine)
            ->view(
                [
                    'html' => 'emails.shared.event',
                    'text' => 'emails.shared.event-text',
                ],
                [
                    'subjectLine' => $this->subjectLine,
                    'preheaderText' => $this->preheaderText,
                    'badge' => $this->badge,
                    'headline' => $this->headline,
                    'recipientName' => $notifiable->name ?? 'there',
                    'intro' => $this->intro,
                    'details' => $this->details,
                    'ctaLabel' => $this->ctaLabel,
                    'ctaUrl' => $ctaUrl,
                    'calloutTitle' => $this->calloutTitle,
                    'calloutBody' => $this->calloutBody,
                    'loginUrl' => "{$frontendUrl}/login",
                    'supportUrl' => "{$frontendUrl}/#contact",
                    'privacyUrl' => "{$frontendUrl}/privacy",
                ]
            )
            ->withSymfonyMessage(function (Email $message): void {
                $message->getHeaders()->addTextHeader('X-Entity-Ref-ID', $this->referenceTag);
            });
    }
}
