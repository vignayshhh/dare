import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { IdentityEntry } from "@/hooks/useGroupIdentity";
import { IdentitySections } from "../IdentitySections";
import type { YearbookMoment } from "../useYearbookArchive";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function() { this.open = true; };
  HTMLDialogElement.prototype.close = function() { this.open = false; };
});

function entry(id: string, kind: IdentityEntry["kind"], extra: Partial<IdentityEntry> = {}): IdentityEntry {
  return {id, kind, title:id, authorId:"member", date:"", description:"", frequency:"", parentId:"", status:"active",
    createdAt:"2026-01-01T00:00:00Z",mediaUrl:"",mediaType:"",votes:[], ...extra};
}
function show(entries: IdentityEntry[], archive:YearbookMoment[] = []) {
  const identity = {entries,loading:false,error:"",reload:jest.fn(),save:jest.fn().mockResolvedValue(undefined),vote:jest.fn().mockResolvedValue(undefined)};
  render(<IdentitySections identity={identity} userId="member" members={[]} archive={archive}/>);
  return identity;
}

test("a completed bucket experience records the completion date and stays a bucket memory", async () => {
  const model = show([entry("Sunrise train","bucket")]);
  fireEvent.click(screen.getByRole("button",{name:"Sunrise train"}));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button",{name:"We did it"}));
  await waitFor(()=>expect(model.save).toHaveBeenCalledWith({id:"Sunrise train",title:"Sunrise train",kind:"bucket",status:"completed",date:expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)}));
});

test("an occasion is saved against its tradition with its own title and date", async () => {
  const model = show([entry("Friday chai","tradition",{frequency:"Weekly"})]);
  fireEvent.click(screen.getByRole("button",{name:/Weekly Friday chai/}));
  fireEvent.click(screen.getByRole("button",{name:"Log an occasion"}));
  fireEvent.change(screen.getByLabelText("Occasion"),{target:{value:"The rain edition"}});
  fireEvent.change(screen.getByLabelText("When it happened"),{target:{value:"2025-07-04"}});
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button",{name:"Log an occasion"}));
  await waitFor(()=>expect(model.save).toHaveBeenCalledWith(expect.objectContaining({kind:"occurrence",parentId:"Friday chai",title:"The rain edition",date:"2025-07-04"}),null));
});

test("archive years have a read-only detail and undated lore stays out of yearly history", () => {
  show([entry("Uncertain date","lore"),entry("New milestone","milestone",{date:"2025-01-01"})],
    [{id:"shared",kind:"album",title:"Trip album",date:"2024-05-12",description:"Photos from the hills",mediaUrl:""}]);
  const yearbook = screen.getByRole("region",{name:"Our legacy"});
  fireEvent.change(within(yearbook).getByLabelText("Yearbook year"),{target:{value:"2024"}});
  expect(within(yearbook).queryByText("Uncertain date")).toBeNull();
  fireEvent.click(within(yearbook).getByRole("button",{name:/Trip album/}));
  expect(within(screen.getByRole("dialog")).getByText("Photos from the hills")).toBeInTheDocument();
  expect(within(screen.getByRole("dialog")).queryByRole("button",{name:"Edit"})).toBeNull();
});
