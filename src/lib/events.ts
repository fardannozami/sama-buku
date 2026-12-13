export type EventItem = {
 id: string; title: string; description: string; date: string; time: string;
 location: string; price: string; link: string; status: 'Published' | 'Draft';
};
export const emptyEvent: EventItem = {id:'',title:'',description:'',date:'',time:'',location:'',price:'',link:'',status:'Draft'};
