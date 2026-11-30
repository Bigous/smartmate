"""Disposable remote hold-contract fixture; invoked by validate-firstmate-actions.mjs."""
import pathlib,tempfile,json,sys
scope={'__name__':'smartmate_actions'};exec(compile(sys.argv[1],'<smartmate_actions>','exec'),scope);execute=scope['execute'];run=scope['run']
source=pathlib.Path(sys.argv[2])
with tempfile.TemporaryDirectory(prefix='smartmate-decision-test-') as directory:
 h=pathlib.Path(directory)
 (h/'bin').symlink_to(source/'bin',target_is_directory=True)
 for child in ['state','data','config','projects']:(h/child).mkdir()
 (h/'data/backlog.md').write_text('## In flight\n\n## Queued\n\n## Done\n')
 (h/'.tasks.toml').write_text('backend = "markdown"\n[markdown]\npath = "data/backlog.md"\narchive = "data/done-archive.md"\ndone_keep = 10\n')
 def command(args):
  code,out,err=run(h,'fm-captain-hold.sh',args)
  if code:raise RuntimeError(err[-1800:])
  return out
 command(['hold','fixture-question','--title','Fictional question','--reason','Choose A or B','--repo','fixture'])
 p=execute(h,{'home':str(h),'action':'decision_preview','task':'fixture-question'})['preview']
 try:execute(h,{'home':str(h),'action':'decision_answer','task':'fixture-question','token':'stale','mode':'close','text':'Choose A'})
 except ValueError:pass
 else:raise AssertionError('Stale token accepted')
 answered=execute(h,{'home':str(h),'action':'decision_answer','task':'fixture-question','token':p['token'],'mode':'close','text':'Choose A, the fictional test option.'})
 assert answered['decision']['recorded']
 command(['hold','fixture-work','--title','Fictional work','--reason','Continue after approval','--repo','fixture'])
 p=execute(h,{'home':str(h),'action':'decision_preview','task':'fixture-work'})['preview']
 (h/'state/.afk').write_text('fixture away posture\n')
 try:execute(h,{'home':str(h),'action':'decision_answer','task':'fixture-work','token':p['token'],'mode':'release','text':'Resume this fictional work.'})
 except ValueError:pass
 else:raise AssertionError('Away hold release was accepted')
 (h/'state/.afk').unlink()
 resumed=execute(h,{'home':str(h),'action':'decision_answer','task':'fixture-work','token':p['token'],'mode':'release','text':'Resume this fictional work.'})
 assert resumed['decision']['recorded']
 print(json.dumps({'close':True,'release':True,'stale_token_rejected':True,'away_release_refused':True,'isolated_home':True}))
