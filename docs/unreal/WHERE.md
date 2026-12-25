# Where Unreal gets built and rendered

> **Closed on December 25, 2026.** The owner decided: no money, and our own engine instead of Unreal (docs/PLAN.md on claude/awesome-keller-i9tmmu). Nothing here was ever run in Unreal. Kept as notes; do not act on it, spend nothing.

Checked December 25, 2026. Prices in US dollars, before tax. Engine: Unreal 5.9, the version Epic's documentation covers today [1].
"Not verified" means no source, or only a private person's report. Nothing here has been tried yet.

**Recommendation: compile for free on GitHub's machines, render on a rented Linux GPU at Runpod. Add a Windows machine only when the first picture is good, or if Linux fails the picture test.** About $70 to $110 in a month with 100 GPU hours. Nothing runs on the owner's laptop.

## What we need
- Epic recommends 32 GB RAM and a graphics card with 8 GB or more, on Windows and on Linux [1][2]. For Lumen: NVIDIA RTX 2000 series or newer [1][2].
- This container (15 GB RAM, no GPU) can prepare files and give orders. It cannot run the editor usefully.
- Epic's ready-made Linux engine (container image) is about 24 GB to download and 57 GB unpacked for 5.8 (not verified for 5.9, private source [3]). Reserve 100 GB for the engine and 100 to 200 GB for project and cache.

## The choices

| | A. GitHub's machines | B. Runpod, Linux | C. Amazon, Windows | D. Google / Azure |
|---|---|---|---|---|
| Good for | compile, import, data checks | the same, plus pictures | everything, incl. the real Steam build | same as B / C |
| Machine | 4 cores, 16 GB, no GPU [4] | RTX 3090 or 4090, 24 GB. Offered today: 3090 with 32 cores/125 GB, 4090 with 8 cores/41 GB; stock "Low" [5] | g6.2xlarge: L4 24 GB, 8 cores, 32 GB | L4, 8 cores, 32 GB / A10 24 GB |
| Per hour | free for public repositories, and ours is public [6] | 3090 $0.50, 4090 $0.89 [5] | $1.35 (Linux $0.98) [7] | Google Linux $0.85 [8], Windows price not verified. Azure Windows $4.86 [9] |
| Storage per month | none | $0.09/GB: 200 GB = $18 [10] | $0.08/GB: 500 GB = $40 [7] | not compared |
| Month with 100 h | **$0** | **$68 to $107** | **$175** | Google about $85 + storage; Azure $486 + storage |
| Lumen, Nanite | no picture | supported by Epic [2] | supported by Epic [1] | as B / C |
| Hardware ray tracing | no | Epic: "experimental" on Vulkan/Linux [11] | yes, DirectX 12 [11] | as B / C |
| How Claude drives it | pushes a branch, reads the log | starts and stops machines from here through Runpod's web interface; key stays hidden from Claude | needs Amazon keys readable by Claude, or a Claude session on the machine | like C |
| Owner's hand work | steps 1 to 4 below | steps 1 to 7 below | account, ask Amazon to raise the GPU limit (new accounts: 0 [12]), sign in to Epic on the machine through remote desktop | like C, limits not checked |

## Risks, plainly
1. **Linux pictures may fail.** Forum users reported Vulkan crashes in 5.8 on Linux; one says 5.8.1 fixed it on AMD [13]. Whether Runpod hands Unreal the graphics part of the driver is not verified; a private project reports that it can, host by host [14]. So the first GPU hour is a test: driver, empty scene with Lumen, one picture. **If there is no stable picture after $10, we stop and go to C.**
2. **Linux is not the product.** Steam players use Windows and DirectX 12. Final look and speed must be judged on C. Epic's Linux image cannot simply make the Windows game: Epic's own Wine route needs the engine built from source first [15]. Not tried.
3. **GitHub's disk.** Officially 14 GB [4]; a private project measured about 118 GB after clean-up [3]. If it does not fit, compiling moves to B.
4. **SSH does not work from here** (tested). B therefore runs a start script that fetches our branch and hands results back over HTTPS. That script is still to be written.
5. **Our repository is public.** Engine files, Epic samples and Fab assets must never be committed.
6. **License.** Until October 2026 Epic's agreement forbade giving engine material to generative AI as prompt input. Epic's change log says update 22 (October 30, 2026) removed that [16]; I could only read this through search, as Epic's site blocks us. The owner should accept the current version, not work under an older one.

## Exact steps for the owner
All in a browser, about half an hour (a guess). Never send a password or key in chat. Steps 1 to 4 cost nothing and are enough to start compiling.

1. **Epic:** sign in or make an account on epicgames.com. Read and accept the current Unreal Engine license, if you agree with it.
2. **Link GitHub:** in the Epic account, under Apps and Accounts, connect GitHub. GitHub then mails an invitation to "EpicGames". Accept it. Check: github.com/EpicGames/UnrealEngine opens.
3. **GitHub key for the engine:** GitHub, Settings, Developer settings, Personal access tokens, **Tokens (classic)**, new token, tick **only `read:packages`**, 90 days. (GitHub accepts only this kind here [17].)
4. **Store it for compiling:** repository GTAVII, Settings, Secrets and variables, Actions, new secret named `GHCR_TOKEN`, paste the key.
5. **Runpod:** make an account on runpod.io and load **$25**. Leave automatic top-up off: at $0 the machines stop by themselves [10].
6. **Store the same GitHub key in Runpod:** under container registry credentials, name `epic`, your GitHub user name, the key.
7. **Runpod key:** make an API key in Runpod. Claude then opens a secure form for `api.runpod.io`; paste it there. Claude never sees it.

Then say "done". Button names on Epic's and Runpod's pages may differ slightly; I could not open the signed-in pages.

## Sources (all read December 25, 2026)
[1] dev.epicgames.com, Hardware and Software Specifications, 5.9 · [2] dev.epicgames.com, Linux Development Requirements, 5.9 · [3] github.com/sniff-yt/unreal-relay (private project) · [4] docs.github.com, GitHub-hosted runners · [5] Runpod live price list, api.runpod.io, "Secure Cloud" · [6] docs.github.com, Actions billing · [7] Amazon price file for US East (N. Virginia), pricing.us-east-1.amazonaws.com · [8] cloud.google.com, accelerator-optimized pricing, g2-standard-8 · [9] prices.azure.com, East US, NV36ads A10 v5 · [10] docs.runpod.io/pods/pricing · [11] dev.epicgames.com, Hardware Ray Tracing, 5.9 · [12] docs.aws.amazon.com, EC2 instance quotas · [13] forums.unrealengine.com, thread 2729632 · [14] github.com/Brennan-VanderLaan/vibecopter-runpod · [15] tensorworks.com.au, March 24, 2026, and github.com/EpicGamesExt/WineResources · [16] unrealengine.com/eula-change-log/unreal, search extract only · [17] docs.github.com, Working with the Container registry
