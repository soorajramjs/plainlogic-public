# Resume shortlister

## One-time setup
1. Install Python 3.10+ from python.org (tick "Add to PATH").
2. Give it access to Claude (a paid Anthropic Console account, separate from a claude.ai subscription).
   Either `ant auth login` (ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart),
   or create an API key at platform.claude.com and run `setx ANTHROPIC_API_KEY your-key`, then open a new window.

## Each job
1. Paste the job description into `job.txt`.
2. Put the resumes in `resumes/` (PDF, DOCX, TXT, PNG, JPG). Empty it between jobs.
3. Double-click `run.bat` (Mac/Linux: `pip install -r requirements.txt` in a venv, then `python shortlist.py`).
4. Check the criteria it shows. Edit `criteria.json` if they are wrong, then press Enter.
5. Open `results/shortlist.html`. Everyone, ranked, is in `results/all_candidates.csv`.

Options: `run.bat --top 15`.

## Know before relying on it
- It is a first pass. Spot-check some people below the cut, and confirm quoted evidence in the resume.
- Resumes are sent to Anthropic's API. Make sure your candidate privacy notice allows that.
- Some places regulate automated hiring tools (for example New York City and the EU). Check yours.
- `results/` holds candidate data. Delete it when the role is closed.
- Cheaper model: change `MODEL` and the two prices at the top of `shortlist.py`.
